from __future__ import annotations

import os
import shutil
import subprocess
import sys
import threading
import time
import tkinter as tk
import webbrowser
from queue import Empty, Queue
from pathlib import Path
from tkinter import ttk
from urllib.error import URLError
from urllib.request import Request, urlopen


DEFAULT_PROJECT_DIRECTORY = Path(r"C:\Users\Usuário\Documents\ToLiso_Git")
PROJECT_DIRECTORY = Path(
    os.environ.get("TOLISOAPP_PROJECT_DIR", str(DEFAULT_PROJECT_DIRECTORY))
).resolve()
PORT = 8080
APP_URL = f"http://127.0.0.1:{PORT}/"
STARTUP_TIMEOUT_SECONDS = 120
LOCAL_DIRECTORY = Path(os.environ.get("LOCALAPPDATA", Path.home() / "AppData" / "Local"))
LOG_PATH = LOCAL_DIRECTORY / "ToLisoApp" / "dev-server.log"


def find_bun() -> str | None:
    executable = shutil.which("bun")
    if executable:
        return executable
    fallback = Path.home() / ".bun" / "bin" / "bun.exe"
    return str(fallback) if fallback.is_file() else None


def project_is_ready() -> bool:
    try:
        request = Request(APP_URL, headers={"User-Agent": "ToLisoAppLocalLauncher/1.0"})
        with urlopen(request, timeout=1.5) as response:
            if response.status != 200 or "text/html" not in response.headers.get("Content-Type", ""):
                return False
            html = response.read(100_000).decode("utf-8", errors="ignore").lower()
            return "economizai" in html or "theme-solaris" in html
    except (OSError, URLError, TimeoutError):
        return False


def validate_installation() -> str:
    if not (PROJECT_DIRECTORY / "package.json").is_file():
        raise RuntimeError(f"Não encontrei o projeto em: {PROJECT_DIRECTORY}")
    bun_executable = find_bun()
    if not bun_executable:
        raise RuntimeError("Bun não foi encontrado. Instale Bun e tente novamente.")
    return bun_executable


def start_server(bun_executable: str, log_file) -> subprocess.Popen:
    environment = os.environ.copy()
    environment.update(
        {
            "ECONOMIZAI_DEV_PORT": str(PORT),
            # O lançador usa o catálogo demonstrativo e não acessa o Supabase.
            "VITE_SUPABASE_URL": "",
            "VITE_SUPABASE_PUBLISHABLE_KEY": "",
            "VITE_SUPABASE_ANON_KEY": "",
        }
    )
    return subprocess.Popen(
        [bun_executable, "run", "dev"],
        cwd=PROJECT_DIRECTORY,
        env=environment,
        stdin=subprocess.DEVNULL,
        stdout=log_file,
        stderr=subprocess.STDOUT,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )


def stop_server(process: subprocess.Popen) -> None:
    if process.poll() is not None:
        return
    process.terminate()
    try:
        process.wait(timeout=8)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait(timeout=3)


def smoke_test(bun_executable: str) -> int:
    if project_is_ready():
        print(f"ToLisoApp já está respondendo em {APP_URL}")
        return 0

    LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
    with LOG_PATH.open("a", encoding="utf-8") as log_file:
        log_file.write("\n--- Teste rápido do lançador ---\n")
        process = start_server(bun_executable, log_file)
        try:
            deadline = time.monotonic() + STARTUP_TIMEOUT_SECONDS
            while time.monotonic() < deadline:
                if process.poll() is not None:
                    print(f"O servidor encerrou com código {process.returncode}. Consulte {LOG_PATH}")
                    return 1
                if project_is_ready():
                    print(f"O servidor iniciou corretamente em {APP_URL}")
                    return 0
                time.sleep(0.5)
            print(f"O servidor não respondeu em {STARTUP_TIMEOUT_SECONDS}s. Consulte {LOG_PATH}")
            return 1
        finally:
            stop_server(process)


class LocalAppLauncher:
    def __init__(self) -> None:
        self.root = tk.Tk()
        self.root.title("ToLisoApp Local")
        self.root.geometry("430x225")
        self.root.resizable(False, False)
        self.root.protocol("WM_DELETE_WINDOW", self.close)
        self.server_process: subprocess.Popen | None = None
        self.log_file = None
        self.owns_server = False
        self.closing = False
        self.ui_queue: Queue[tuple[str, object]] = Queue()

        content = ttk.Frame(self.root, padding=18)
        content.pack(fill="both", expand=True)
        ttk.Label(content, text="ToLisoApp local", font=("Segoe UI", 16, "bold")).pack(anchor="w")
        ttk.Label(content, text=f"Catálogo demonstrativo · {APP_URL}").pack(anchor="w", pady=(3, 12))
        self.status = tk.StringVar(value="Preparando para iniciar...")
        ttk.Label(content, textvariable=self.status, wraplength=390).pack(anchor="w")

        buttons = ttk.Frame(content)
        buttons.pack(anchor="w", pady=(18, 10))
        self.open_button = ttk.Button(buttons, text="Iniciar e abrir", command=self.start)
        self.open_button.pack(side="left")
        self.stop_button = ttk.Button(buttons, text="Parar servidor", command=self.stop, state="disabled")
        self.stop_button.pack(side="left", padx=(8, 0))
        ttk.Button(buttons, text="Ver log", command=self.open_log).pack(side="left", padx=(8, 0))

        self.hint = tk.StringVar(value="O servidor para quando você fechar esta janela.")
        ttk.Label(content, textvariable=self.hint, wraplength=390).pack(anchor="w")
        self.root.after(100, self._drain_ui_queue)
        self.root.after(250, self.start)

    def _post(self, action: str, value: object) -> None:
        if self.closing:
            return
        self.ui_queue.put((action, value))

    def _drain_ui_queue(self) -> None:
        if self.closing:
            return
        while True:
            try:
                action, value = self.ui_queue.get_nowait()
            except Empty:
                break
            if action == "ready":
                self._ready(owns_server=bool(value))
            elif action == "error":
                self._show_error(str(value))
            elif action == "status":
                self.status.set(str(value))
        self.root.after(100, self._drain_ui_queue)

    def start(self) -> None:
        if self.server_process is not None and self.server_process.poll() is None:
            self.open_app()
            return
        self.open_button.configure(state="disabled")
        self.status.set("Iniciando o servidor local...")
        threading.Thread(target=self._start_worker, daemon=True).start()

    def _start_worker(self) -> None:
        try:
            bun_executable = validate_installation()
            if project_is_ready():
                self._post("ready", False)
                return

            LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
            self.log_file = LOG_PATH.open("a", encoding="utf-8")
            self.log_file.write("\n--- ToLisoApp Local iniciado ---\n")
            self.log_file.flush()
            self.server_process = start_server(bun_executable, self.log_file)
            if self.closing:
                stop_server(self.server_process)
                return

            deadline = time.monotonic() + STARTUP_TIMEOUT_SECONDS
            while time.monotonic() < deadline:
                if self.closing:
                    stop_server(self.server_process)
                    return
                if self.server_process.poll() is not None:
                    raise RuntimeError(
                        f"O servidor encerrou com código {self.server_process.returncode}."
                    )
                if project_is_ready():
                    self._post("ready", True)
                    return
                time.sleep(0.5)
            raise RuntimeError(f"O servidor não respondeu em {STARTUP_TIMEOUT_SECONDS} segundos.")
        except Exception as error:
            self._post("error", str(error))

    def _ready(self, owns_server: bool) -> None:
        if self.closing:
            if owns_server and self.server_process is not None:
                stop_server(self.server_process)
            return
        self.owns_server = owns_server
        self.status.set(f"Aplicação pronta em {APP_URL}")
        self.open_button.configure(text="Abrir app", command=self.open_app, state="normal")
        self.stop_button.configure(state="normal" if owns_server else "disabled")
        self.hint.set(
            "Mantenha esta janela aberta; feche-a ou clique Parar servidor para encerrar."
            if owns_server
            else "O servidor já estava aberto; esta janela não pode pará-lo."
        )
        self.open_app()
        self.root.after(1_000, self._monitor_server)

    def _show_error(self, message: str) -> None:
        if self.closing:
            return
        self.status.set(f"Não consegui iniciar o servidor: {message}")
        self.hint.set(f"O log de inicialização fica em {LOG_PATH}")
        self.open_button.configure(text="Tentar novamente", command=self.start, state="normal")
        if self.log_file is not None:
            self.log_file.close()
            self.log_file = None

    def _monitor_server(self) -> None:
        if self.closing or self.server_process is None or self.server_process.poll() is None:
            if not self.closing:
                self.root.after(1_000, self._monitor_server)
            return
        self.server_process = None
        self.owns_server = False
        self.stop_button.configure(state="disabled")
        self.open_button.configure(text="Iniciar e abrir", command=self.start, state="normal")
        self.status.set(f"Servidor parado. Log: {LOG_PATH}")
        self._close_log()

    def open_app(self) -> None:
        if not webbrowser.open(APP_URL, new=2):
            self.status.set(f"Copie este endereço para o navegador: {APP_URL}")

    def stop(self) -> None:
        if self.server_process is not None:
            stop_server(self.server_process)
            self.server_process = None
        self.owns_server = False
        self.stop_button.configure(state="disabled")
        self.open_button.configure(text="Iniciar e abrir", command=self.start, state="normal")
        self.status.set("Servidor local parado.")
        self.hint.set("Clique em Iniciar e abrir para testar novamente.")
        self._close_log()

    def open_log(self) -> None:
        LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
        LOG_PATH.touch(exist_ok=True)
        os.startfile(LOG_PATH)  # type: ignore[attr-defined]

    def _close_log(self) -> None:
        if self.log_file is not None:
            self.log_file.close()
            self.log_file = None

    def close(self) -> None:
        self.closing = True
        if self.owns_server and self.server_process is not None:
            stop_server(self.server_process)
        self._close_log()
        self.root.destroy()

    def run(self) -> None:
        self.root.mainloop()


def main() -> int:
    try:
        bun_executable = validate_installation()
    except RuntimeError as error:
        print(error, file=sys.stderr)
        return 1

    if "--check" in sys.argv:
        print(f"Projeto: {PROJECT_DIRECTORY}")
        print(f"Bun: {bun_executable}")
        print(f"Endereço: {APP_URL}")
        print(f"Servidor ativo: {'sim' if project_is_ready() else 'não'}")
        return 0
    if "--smoke" in sys.argv:
        return smoke_test(bun_executable)

    LocalAppLauncher().run()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
