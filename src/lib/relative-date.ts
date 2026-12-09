const DAY = 86_400_000;

const dayIndex = (date: Date) =>
  Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);

/** "Termina hoje" / "Termina em 2 dias" — só com validade real e próxima. */
export function endingLabel(expiresAt: string, now: Date = new Date()): string | null {
  const end = new Date(expiresAt);
  if (Number.isNaN(end.getTime()) || end.getTime() <= now.getTime()) return null;
  const days = dayIndex(end) - dayIndex(now);
  if (days === 0) return "Termina hoje";
  if (days === 1) return "Termina amanhã";
  return days <= 3 ? `Termina em ${days} dias` : null;
}

/** "há 2 h" / "ontem" / "em 03/12" para a última verificação. */
export function checkedLabel(checkedAt: string, now: Date = new Date()): string | null {
  const checked = new Date(checkedAt);
  if (Number.isNaN(checked.getTime()) || checked.getTime() > now.getTime()) return null;
  const days = dayIndex(now) - dayIndex(checked);
  if (days === 0) {
    const hours = Math.floor((now.getTime() - checked.getTime()) / 3_600_000);
    return hours < 1 ? "há pouco" : `há ${hours} h`;
  }
  if (days === 1) return "ontem";
  return `em ${checked.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`;
}
