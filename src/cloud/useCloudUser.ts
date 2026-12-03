import { useEffect, useState } from 'react';
import { getSignedInUser, onAuthChange, type CloudUser } from './index';
import { CLOUD_FEATURES_ENABLED } from './config';

/**
 * 当前登录用户。
 *
 * SDK 会把会话（access token + refresh handle）持久化在本地，所以刷新 / 重开页面后
 * `getSession()` 仍然能拿到用户 —— 这就是「保持登录状态」的来源，不需要额外存密码。
 *
 * 非发布域名下云端不可用，直接返回 ready 的空会话，避免每处都判环境。
 */
export function useCloudUser(): { user: CloudUser | null; ready: boolean } {
  const [user, setUser] = useState<CloudUser | null>(null);
  const [ready, setReady] = useState(!CLOUD_FEATURES_ENABLED);

  useEffect(() => {
    if (!CLOUD_FEATURES_ENABLED) return;
    let alive = true;

    getSignedInUser()
      .then((u) => {
        if (alive) setUser(u);
      })
      .finally(() => {
        if (alive) setReady(true);
      });

    const off = onAuthChange((u) => setUser(u));
    return () => {
      alive = false;
      off();
    };
  }, []);

  return { user, ready };
}
