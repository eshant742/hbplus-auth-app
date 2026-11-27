const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const Module = require("node:module");
const babel = require("@babel/core");

/**
 * Loads an ES module from src/ using Babel so we test the exact source files
 * consumed by Metro/Expo without maintaining duplicate CommonJS copies.
 */
function loadSourceModule(relativePath, mocks = {}) {
  const absPath = path.resolve(__dirname, "..", relativePath);
  const { code } = babel.transformFileSync(absPath, {
    presets: ["babel-preset-expo"],
    babelrc: false,
    configFile: false,
  });

  const mod = new Module(absPath);
  mod.filename = absPath;
  mod.paths = Module._nodeModulePaths(path.dirname(absPath));

  const originalRequire = mod.require.bind(mod);
  mod.require = (request) => {
    if (request in mocks) {
      return mocks[request];
    }
    if (request.startsWith(".")) {
      const resolved = path.resolve(path.dirname(absPath), request) + ".js";
      return loadSourceModule(path.relative(path.resolve(__dirname, ".."), resolved), mocks);
    }
    return originalRequire(request);
  };

  mod._compile(code, absPath);
  return mod.exports;
}

const mockReactNative = {
  Platform: {
    OS: "web",
    select: (map) => map.web ?? map.default,
  },
};

const envModule = loadSourceModule("src/config/env.js", {
  "react-native": mockReactNative,
});

const domainModule = loadSourceModule("src/utils/domain.js", {
  "react-native": mockReactNative,
});

function makeFakeJwt(payloadObj) {
  const encode = (obj) =>
    Buffer.from(JSON.stringify(obj), "utf8")
      .toString("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
  return `${encode({ alg: "RS256", typ: "JWT" })}.${encode(payloadObj)}.sig`;
}

test("isAllowedDomain accepts valid @hbplus.fit emails regardless of casing or outer whitespace", () => {
  assert.equal(domainModule.isAllowedDomain("example@hbplus.fit"), true);
  assert.equal(domainModule.isAllowedDomain("Example@HBPLUS.FIT"), true);
  assert.equal(domainModule.isAllowedDomain("  intern.test@hbplus.fit  "), true);
});

test("isAllowedDomain rejects personal and lookalike domains", () => {
  assert.equal(domainModule.isAllowedDomain("example@gmail.com"), false);
  assert.equal(domainModule.isAllowedDomain("user@hbplus.fit.evil.com"), false);
  assert.equal(domainModule.isAllowedDomain("user@fakehbplus.fit"), false);
  assert.equal(domainModule.isAllowedDomain("user@sub.hbplus.fit"), false);
});

test("isAllowedDomain rejects malformed, multi-@, and empty inputs", () => {
  assert.equal(domainModule.isAllowedDomain("attacker@hbplus.fit@gmail.com"), false);
  assert.equal(domainModule.isAllowedDomain("@hbplus.fit"), false);
  assert.equal(domainModule.isAllowedDomain("user name@hbplus.fit"), false);
  assert.equal(domainModule.isAllowedDomain(""), false);
  assert.equal(domainModule.isAllowedDomain(null), false);
  assert.equal(domainModule.isAllowedDomain(undefined), false);
});

test("resolveUserRole assigns admin to allowlisted emails and respects database roles", () => {
  assert.equal(domainModule.resolveUserRole("admin@hbplus.fit"), "admin");
  assert.equal(domainModule.resolveUserRole("ADMIN@HBPLUS.FIT"), "admin");
  assert.equal(domainModule.resolveUserRole("intern@hbplus.fit"), "user");
  assert.equal(domainModule.resolveUserRole("intern@hbplus.fit", "admin"), "admin");
  assert.equal(domainModule.resolveUserRole("intern@hbplus.fit", "invalid_role"), "user");
});

test("decodeJwtPayload extracts claims safely and returns null on malformed tokens", () => {
  const token = makeFakeJwt({
    email: "member@hbplus.fit",
    email_verified: true,
  });
  const claims = domainModule.decodeJwtPayload(token);
  assert.equal(claims.email, "member@hbplus.fit");
  assert.equal(claims.email_verified, true);

  assert.equal(domainModule.decodeJwtPayload("not-a-jwt"), null);
  assert.equal(domainModule.decodeJwtPayload("a.!!!.c"), null);
  assert.equal(domainModule.decodeJwtPayload(null), null);
});

test("getInitials derives clean two-letter initials from display name or email", () => {
  assert.equal(domainModule.getInitials("Eshant Gupta", "eshant@hbplus.fit"), "EG");
  assert.equal(domainModule.getInitials("Priya", "priya@hbplus.fit"), "PR");
  assert.equal(domainModule.getInitials("", "alex@hbplus.fit"), "AL");
});

test("DOMAIN_ERROR_MESSAGE matches expected access restriction wording", () => {
  assert.equal(
    envModule.DOMAIN_ERROR_MESSAGE,
    "Access restricted. Please login using your official domain email."
  );
});
