/**
 * Moodie Pet v2.5 — 安全通信与生态联动增强补丁 (patch-sensor-auth.js)
 * ================================================================
 * 1. 轻量本地 Token 鉴权 (AuthMiddleware) 与 Origin 白名单防护
 * 2. 解耦的 Pub/Sub 事件总线 (SensorEventBus)
 * 3. 增强版感知网关代理与双向 IDE/Agent 联动接口规范
 */

const { EventEmitter } = require('events');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
function defaultTokenFile(){return process.env.MOODIE_TOKEN_FILE||path.join(os.homedir(),'.moodie-pet','token');}

class SensorEventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(50);
  }

  subscribe(topic, handler) {
    this.on(topic, handler);
    return () => this.off(topic, handler);
  }

  publish(topic, payload) {
    this.emit(topic, payload);
    this.emit('*', { topic, payload, timestamp: Date.now() });
  }
}

class AuthMiddleware {
  constructor(options = {}) {
    this.token = options.token || process.env.MOODIE_TOKEN || crypto.randomBytes(32).toString('hex');
    this.tokenFile = options.tokenFile || defaultTokenFile();
    this.allowedOrigins = options.allowedOrigins || ['http://127.0.0.1','http://localhost','vscode-webview://'];
  }
  persistToken(){ // 仅服务成功监听后调用,避免临时实例覆盖运行中token
    fs.mkdirSync(path.dirname(this.tokenFile),{recursive:true,mode:0o700});
    fs.writeFileSync(this.tokenFile,this.token,{mode:0o600});
    try{fs.chmodSync(this.tokenFile,0o600);}catch(_){}
  }

  validateOrigin(origin) {
    if (!origin) return true;
    if (origin.startsWith('vscode-webview://')) return true;
    try{const u=new URL(origin);return (u.protocol==='http:'||u.protocol==='https:')&&(u.hostname==='127.0.0.1'||u.hostname==='localhost');}catch(_){return false;}
  }

  validateToken(reqToken) {
    if (!reqToken || typeof reqToken !== 'string') return false; // 鉴权必带
    const a=Buffer.from(reqToken), b=Buffer.from(this.token);
    return a.length===b.length && crypto.timingSafeEqual(a,b);
  }

  handleHttpRequest(req, res, next) {
    const origin = req.headers['origin'];
    if (origin && !this.validateOrigin(origin)) {
      res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: 'Forbidden: Invalid Origin' }));
      return false;
    }

    const authHeader = req.headers['x-moodie-token'] || req.headers['authorization'];
    const token = authHeader ? authHeader.replace(/^Bearer\s+/i, '') : null;

    if (!this.validateToken(token)) {
      res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: 'Unauthorized: Invalid or missing token' }));
      return false;
    }

    if (typeof next === 'function') next();
    return true;
  }

  validateWsUpgrade(req) {
    const origin = req.headers['origin'];
    if (origin && !this.validateOrigin(origin)) {
      return { ok: false, code: 403, reason: 'Invalid Origin' };
    }

    const protocols = req.headers['sec-websocket-protocol'] || '';
    const parts = protocols.split(',').map((s) => s.trim());
    const tokenPart = parts.find((p) => p.startsWith('token.'));
    const token = tokenPart ? tokenPart.slice(6) : (req.headers['x-moodie-token'] || null);

    if (!this.validateToken(token)) {
      return { ok: false, code: 401, reason: 'Unauthorized Token' };
    }

    return { ok: true, acceptedProtocol: tokenPart || parts[0] };
  }
}

module.exports = {
  SensorEventBus,
  AuthMiddleware,
  defaultTokenFile
};
