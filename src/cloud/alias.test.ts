// @vitest-environment jsdom
/**
 * 用户名 → 邮箱 映射的单测。
 *
 * 这层是「用户名登录」体验的全部实现：平台只认邮箱，所以映射错一步，
 * 用户就会拿到「账号不存在」这种莫名其妙的报错。
 */

import { beforeEach, describe, expect, it } from 'vitest';
import {
  forgetAccount,
  lastAccount,
  listAccounts,
  looksLikeEmail,
  rememberAccount,
  resolveAccount,
  toEmail,
} from './alias';

beforeEach(() => {
  localStorage.clear();
});

describe('looksLikeEmail', () => {
  it('识别邮箱', () => {
    expect(looksLikeEmail('a@b.com')).toBe(true);
    expect(looksLikeEmail('  a.b-c@sub.example.cn  ')).toBe(true);
  });

  it('用户名 / 残缺输入不算邮箱', () => {
    expect(looksLikeEmail('小钟')).toBe(false);
    expect(looksLikeEmail('zhong')).toBe(false);
    expect(looksLikeEmail('a@b')).toBe(false);
    expect(looksLikeEmail('a b@c.com')).toBe(false);
    expect(looksLikeEmail('')).toBe(false);
  });
});

describe('rememberAccount / resolveAccount', () => {
  it('记住后能按用户名找回邮箱', () => {
    rememberAccount('小钟', 'zhong@example.com');
    expect(resolveAccount('小钟')?.email).toBe('zhong@example.com');
  });

  it('用户名匹配忽略大小写', () => {
    rememberAccount('Zhong', 'zhong@example.com');
    expect(resolveAccount('zhong')?.email).toBe('zhong@example.com');
    expect(resolveAccount('ZHONG')?.email).toBe('zhong@example.com');
  });

  it('同一用户名再次记住会覆盖邮箱，不产生重复', () => {
    rememberAccount('小钟', 'old@example.com');
    rememberAccount('小钟', 'new@example.com');
    expect(listAccounts()).toHaveLength(1);
    expect(resolveAccount('小钟')?.email).toBe('new@example.com');
  });

  it('同一邮箱换用户名时只保留最新一条', () => {
    rememberAccount('甲', 'same@example.com');
    rememberAccount('乙', 'same@example.com');
    expect(listAccounts()).toHaveLength(1);
    expect(resolveAccount('乙')?.email).toBe('same@example.com');
    expect(resolveAccount('甲')).toBeNull();
  });

  it('最近登录的排在最前', () => {
    rememberAccount('甲', 'a@example.com');
    rememberAccount('乙', 'b@example.com');
    expect(lastAccount()?.username).toBe('乙');
  });

  it('非法输入被忽略（空用户名 / 非邮箱）', () => {
    rememberAccount('', 'a@example.com');
    rememberAccount('小钟', 'not-an-email');
    expect(listAccounts()).toHaveLength(0);
  });

  it('forgetAccount 只删指定账号', () => {
    rememberAccount('甲', 'a@example.com');
    rememberAccount('乙', 'b@example.com');
    forgetAccount('甲');
    expect(listAccounts()).toHaveLength(1);
    expect(resolveAccount('甲')).toBeNull();
    expect(resolveAccount('乙')?.email).toBe('b@example.com');
  });

  it('最多保留 8 个账号', () => {
    for (let i = 0; i < 12; i++) rememberAccount(`u${i}`, `u${i}@example.com`);
    expect(listAccounts()).toHaveLength(8);
  });
});

describe('toEmail：把用户输入统一成邮箱', () => {
  it('输入就是邮箱时原样返回', () => {
    const r = toEmail('  me@example.com ');
    expect(r.email).toBe('me@example.com');
    expect(r.alias).toBeNull();
  });

  it('输入是记住的用户名时换成邮箱', () => {
    rememberAccount('小钟', 'zhong@example.com');
    const r = toEmail('小钟');
    expect(r.email).toBe('zhong@example.com');
    expect(r.alias?.username).toBe('小钟');
  });

  it('输入是没记住的用户名时原样返回（交给后端报错，不在这里瞎猜）', () => {
    const r = toEmail('陌生人');
    expect(r.email).toBe('陌生人');
    expect(r.alias).toBeNull();
  });
});
