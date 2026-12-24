import app from '../hono/hono';
import userContext from '../security/user-context';
import result from '../model/result';
import imapPasswordService from '../service/imap-password-service';
import jwtUtils from '../utils/jwt-utils';
import BizError from '../error/biz-error';
import { t } from '../i18n/i18n';
import constant from '../const/constant';
import settingService, { safeEqual } from '../service/setting-service';

// [S37] 第三方客户端（IMAP）接口：
// - /imap/auth：网关专用（无 JWT，security.js exclude 已放行该前缀），邮箱 + 应用密码 → 换 1 小时 token
// - 其余为用户 JWT 管理接口（个人设置卡片用）
// token 载荷 { userId, accountId, scope:'imap', spa:true }：spa=true 走免 KV 校验通道（security.js S33 逻辑），
// 但 scope='imap' 仅用于识别，底层 /email/* 归属校验仍按 userId 生效，跨用户不可见。

const IMAP_TOKEN_TTL = 3600; // 1 小时

const FAIL_KEY_PREFIX = 'imap_fail:';
const FAIL_LIMIT_DEFAULT = 30;
const FAIL_WINDOW_DEFAULT = 900;
const AUTH_EMAIL_MAX_LEN = 254;

async function checkGatewayKey(c) {
	const settingRow = await settingService.query(c);
	const expect = String(settingRow.imapHbKey || '').trim();
	const got = String(c.req.header('authorization') || '').trim();
	if (!expect || !got || !safeEqual(expect, got)) {
		throw new BizError(t('unauthorized'), 401);
	}
}

function normalizeAuthEmail(email) {
	const mail = String(email || '').trim().toLowerCase();
	if (!mail || mail.length > AUTH_EMAIL_MAX_LEN || !/^[^\s@]+@[^\s@]+$/.test(mail)) return null;
	return mail;
}

async function failKey(c, mail) {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(mail));
	const hex = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
	return FAIL_KEY_PREFIX + hex;
}

async function getFailRule(c) {
	const s = await settingService.query(c);
	const limitRaw = Number(s.imapFailLimit ?? FAIL_LIMIT_DEFAULT);
	const windowRaw = Number(s.imapFailWindow ?? FAIL_WINDOW_DEFAULT);
	const limit = Number.isSafeInteger(limitRaw) && limitRaw >= 0 && limitRaw <= 1000 ? limitRaw : FAIL_LIMIT_DEFAULT;
	const window = Number.isSafeInteger(windowRaw) && windowRaw >= 60 && windowRaw <= 86400 ? windowRaw : FAIL_WINDOW_DEFAULT;
	return { limit, window };
}

async function checkFailLimit(c, mail) {
	const { limit, window } = await getFailRule(c);
	if (limit <= 0 || !mail) return { key: null, n: 0, limit, window, blocked: false };
	const key = await failKey(c, mail);
	let val = null;
	try {
		val = await c.env.kv.get(key);
	} catch (e) { /* 尽力而为 */ }
	const n = val ? Number(val) : 0;
	return { key, n, limit, window, blocked: n >= limit };
}

async function recordFail(c, limiter) {
	if (!limiter.key || limiter.blocked) return;
	try {
		await c.env.kv.put(limiter.key, String(limiter.n + 1), { expirationTtl: limiter.window });
	} catch (e) { /* 尽力而为 */ }
}

app.get('/imap/accounts', async (c) => {
	const list = await imapPasswordService.listMyAccounts(c, userContext.getUserId(c));
	return c.json(result.ok(list));
});

app.get('/imap/password/list', async (c) => {
	const list = await imapPasswordService.list(c, userContext.getUserId(c));
	return c.json(result.ok(list));
});

app.post('/imap/password', async (c) => {
	const data = await imapPasswordService.create(c, userContext.getUserId(c), await c.req.json());
	return c.json(result.ok(data));
});

app.post('/imap/password/reset/:id', async (c) => {
	const data = await imapPasswordService.reset(c, userContext.getUserId(c), c.req.param('id'));
	return c.json(result.ok(data));
});

app.put('/imap/password/status/:id', async (c) => {
	const body = await c.req.json();
	await imapPasswordService.setStatus(c, userContext.getUserId(c), c.req.param('id'), body.status);
	return c.json(result.ok());
});

app.put('/imap/password/name/:id', async (c) => {
	const body = await c.req.json();
	const data = await imapPasswordService.rename(c, userContext.getUserId(c), c.req.param('id'), body?.name);
	return c.json(result.ok(data));
});

app.delete('/imap/password/:id', async (c) => {
	await imapPasswordService.del(c, userContext.getUserId(c), c.req.param('id'));
	return c.json(result.ok());
});

app.post('/imap/auth', async (c) => {
	await checkGatewayKey(c);
	const body = await c.req.json();
	const { email, password } = body || {};
	const mail = normalizeAuthEmail(email);
	if (!mail || !(await imapPasswordService.accountExists(c, mail))) {
		throw new BizError(t('imapAuthFail'), 401);
	}
	const limiter = await checkFailLimit(c, mail);
	// 容错：客户端可能带入空格 / 横线 / 大写
	const normalized = String(password || '').replace(/[\s-]/g, '').toLowerCase();
	const verified = await imapPasswordService.verify(c, mail, normalized);
	if (!verified) {
		await recordFail(c, limiter);
		if (limiter.blocked) throw new BizError(t('imapAuthRateLimit'), 429);
		throw new BizError(t('imapAuthFail'), 401);
	}
	if (limiter.key) {
		try {
			await c.env.kv.delete(limiter.key);
		} catch (e) { /* 尽力而为 */ }
	}
	const token = await jwtUtils.generateToken(c, { gen: constant.AUTH_GEN,
		userId: verified.userId,
		accountId: verified.accountId,
		scope: 'imap',
		spa: true,
	}, IMAP_TOKEN_TTL);
	return c.json(result.ok({
		token,
		userId: verified.userId,
		accountId: verified.accountId,
		email: verified.email,
		expiresIn: IMAP_TOKEN_TTL,
	}));
});

// [S55] 网关心跳：网关每小时 POST 一次（security.js exclude 已放行，凭上报密钥自校验）。
// 只落状态字段（时间 / 版本 / 证书天数 / 自报域名），不记录 IP，响应不含站点信息。
app.post('/imap/heartbeat', async (c) => {
	const body = await c.req.json().catch(() => ({}));
	const data = await settingService.touchHeartbeat(c, body);
	return c.json(result.ok(data));
});
