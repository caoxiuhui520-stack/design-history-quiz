/**
 * 用户名 ↔ 邮箱 的本机别名表。
 *
 * 背景：平台的身份源只有 email（验证码 / 密码），没有「用户名登录」这类 provider，
 * 而数据库的 data plane 又要求真实会话（匿名请求会被拒）。所以真正的用户名账号做不出来。
 *
 * 折中方案：在本机记一份「用户名 → 邮箱」映射。用户下次只输「用户名 + 密码」，
 * 前端把用户名换成对应邮箱再调登录接口 —— 用起来就是用户名登录。
 *
 * 限制（必须让用户知道）：映射只在本机 localStorage，换设备 / 清缓存后要重新输一次邮箱。
 * 真正的账号体系仍然是邮箱，这也是跨设备能恢复进度的前提。
 */

const KEY = 'dsquiz:accounts:v1';
/** 最多记 8 个账号，避免无限增长 */
const MAX = 8;

export interface AccountAlias {
  username: string;
  email: string;
  lastAt: number;
}

function readAll(): AccountAlias[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is AccountAlias =>
        Boolean(x) && typeof x.username === 'string' && typeof x.email === 'string',
    );
  } catch {
    return [];
  }
}

function writeAll(list: AccountAlias[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* 隐私模式 / 配额满：静默降级，不影响登录本身 */
  }
}

/** 登录成功后记住「用户名 → 邮箱」，供下次快捷登录 */
export function rememberAccount(username: string, email: string): void {
  const u = username.trim();
  const e = email.trim().toLowerCase();
  if (!u || !e || !e.includes('@')) return;

  const rest = readAll().filter(
    (a) => a.username.toLowerCase() !== u.toLowerCase() && a.email.toLowerCase() !== e,
  );
  writeAll([{ username: u, email: e, lastAt: Date.now() }, ...rest]);
}

/** 最近一次登录的账号，用于登录页预填 */
export function lastAccount(): AccountAlias | null {
  return readAll()[0] ?? null;
}

/** 按用户名找邮箱（大小写不敏感） */
export function resolveAccount(input: string): AccountAlias | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;
  return readAll().find((a) => a.username.toLowerCase() === s) ?? null;
}

export function listAccounts(): AccountAlias[] {
  return readAll();
}

export function forgetAccount(username: string): void {
  const u = username.trim().toLowerCase();
  writeAll(readAll().filter((a) => a.username.toLowerCase() !== u));
}

/** 看起来像个邮箱（用于区分用户输的是用户名还是邮箱） */
export function looksLikeEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
}

/**
 * 把「用户名或邮箱」统一解析成邮箱。
 * 命中别名 → 换成邮箱；本身是邮箱 → 原样返回；都没有 → 原样返回（交给后端报错）。
 */
export function toEmail(input: string): { email: string; alias: AccountAlias | null } {
  const raw = input.trim();
  if (looksLikeEmail(raw)) return { email: raw, alias: null };
  const alias = resolveAccount(raw);
  return { email: alias ? alias.email : raw, alias };
}
