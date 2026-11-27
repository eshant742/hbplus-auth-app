const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const Module = require("node:module");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const babel = require("@babel/core");

const projectRoot = path.resolve(__dirname, "..");

function createStubModule(exportsObj) {
  return exportsObj;
}

const mockAuthState = {
  user: null,
  profile: null,
  userRole: null,
  sessionMeta: null,
  dbSynced: false,
  isAuthenticated: false,
  initializing: false,
  isAuthenticating: false,
  authError: null,
  configStatus: { firebaseReady: true, googleOAuthReady: true, missingKeys: [] },
  requestReady: true,
  signIn: () => {},
  signOut: () => {},
  refreshSession: () => {},
  clearError: () => {},
};

const iconStub = new Proxy(
  {},
  {
    get: () => function IconStub(props) {
      return React.createElement("span", { "data-icon": props.name });
    },
  }
);

const rnWeb = require("react-native-web");

function loadWithMocks(relativePath, extraMocks = {}, cache = new Map()) {
  const absPath = path.resolve(projectRoot, relativePath);
  if (cache.has(absPath)) {
    return cache.get(absPath);
  }

  const { code } = babel.transformFileSync(absPath, {
    presets: [["babel-preset-expo", { web: {} }]],
    babelrc: false,
    configFile: false,
  });

  const mod = new Module(absPath);
  mod.filename = absPath;
  mod.paths = Module._nodeModulePaths(path.dirname(absPath));

  const stubMap = {
    "react-native": rnWeb,
    "react-native-safe-area-context": {
      SafeAreaView: ({ children, style }) =>
        React.createElement("div", { style }, children),
      SafeAreaProvider: ({ children }) => React.createElement("div", null, children),
    },
    "@expo/vector-icons": iconStub,
    "../context/AuthContext": {
      useAuth: () => mockAuthState,
      __esModule: true,
      default: React.createContext(mockAuthState),
    },
    "../services/userService": {
      fetchUserDirectory: async () => ({ users: [], error: null }),
      updateUserRole: async () => {},
      syncUserProfile: async () => ({ profile: null, synced: false, error: null }),
    },
    "../config/firebase": {
      app: {},
      auth: {},
      db: {},
    },
    ...extraMocks,
  };

  mod.require = (request) => {
    if (request in stubMap) {
      return stubMap[request];
    }
    if (request.startsWith(".")) {
      const candidate = path.resolve(path.dirname(absPath), request);
      const withExt = candidate.endsWith(".js") ? candidate : `${candidate}.js`;
      return loadWithMocks(path.relative(projectRoot, withExt), extraMocks, cache);
    }
    return require(request);
  };

  const exportsTarget = {};
  cache.set(absPath, exportsTarget);
  mod._compile(code, absPath);
  Object.assign(exportsTarget, mod.exports);
  return mod.exports;
}

const LoginScreen = loadWithMocks("src/screens/LoginScreen.js").default;
const DashboardScreen = loadWithMocks("src/screens/DashboardScreen.js").default;
const ProtectedRoute = loadWithMocks("src/components/ProtectedRoute.js").default;

test("LoginScreen renders brand header, Login with Google button, and restriction error when present", () => {
  Object.assign(mockAuthState, {
    isAuthenticated: false,
    initializing: false,
    authError: "Access restricted. Please login using your official domain email.",
    configStatus: { firebaseReady: true, googleOAuthReady: true, missingKeys: [] },
  });

  const html = ReactDOMServer.renderToStaticMarkup(React.createElement(LoginScreen));
  assert.match(html, /HB\+ Workspace/);
  assert.match(html, /Login with Google/);
  assert.match(html, /Access restricted\. Please login using your official domain email\./);
  assert.doesNotMatch(html, /Setup required/);
});

test("ProtectedRoute blocks DashboardScreen when unauthenticated and renders LoginScreen instead", () => {
  Object.assign(mockAuthState, {
    user: null,
    profile: null,
    userRole: null,
    isAuthenticated: false,
    initializing: false,
    authError: null,
  });

  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(
      ProtectedRoute,
      null,
      React.createElement(DashboardScreen)
    )
  );
  assert.match(html, /Sign in to continue/);
  assert.doesNotMatch(html, /Workspace Dashboard/);
});

test("DashboardScreen renders user details and hides Admin panel for standard user role", () => {
  Object.assign(mockAuthState, {
    user: {
      uid: "uid-user-1",
      email: "intern@hbplus.fit",
      displayName: "Eshant Gupta",
      emailVerified: true,
    },
    profile: {
      uid: "uid-user-1",
      email: "intern@hbplus.fit",
      displayName: "Eshant Gupta",
      role: "user",
    },
    userRole: "user",
    sessionMeta: {
      provider: "google.com",
      storageLayer: "Browser IndexedDB (Firebase SDK)",
      issuedAt: "2026-11-27T12:00:00.000Z",
      expiresAt: "2026-11-27T13:00:00.000Z",
    },
    dbSynced: true,
    isAuthenticated: true,
    initializing: false,
    authError: null,
  });

  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(
      ProtectedRoute,
      null,
      React.createElement(DashboardScreen)
    )
  );
  assert.match(html, /Workspace Dashboard/);
  assert.match(html, /Eshant Gupta/);
  assert.match(html, /intern@hbplus\.fit/);
  assert.match(html, /Domain verified/);
  assert.match(html, /Log out/);
  assert.doesNotMatch(html, /Workspace Directory \(Admin\)/);
});

test("DashboardScreen renders AdminUsersPanel when signed in user has admin role", () => {
  Object.assign(mockAuthState, {
    user: {
      uid: "uid-admin-1",
      email: "admin@hbplus.fit",
      displayName: "HB Admin",
      emailVerified: true,
    },
    profile: {
      uid: "uid-admin-1",
      email: "admin@hbplus.fit",
      displayName: "HB Admin",
      role: "admin",
    },
    userRole: "admin",
    dbSynced: true,
    isAuthenticated: true,
    initializing: false,
  });

  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(
      ProtectedRoute,
      null,
      React.createElement(DashboardScreen)
    )
  );
  assert.match(html, /Workspace Directory \(Admin\)/);
  assert.match(html, /admin@hbplus\.fit/);
});
