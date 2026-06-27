// ╔══════════════════════════════════════════════════════════════════════╗
// ║  📍 ALL API ENDPOINTS                                                ║
// ╚══════════════════════════════════════════════════════════════════════╝

export const ENDPOINTS = {
  // ─── Authentication ────────────────────────────────────────────────────
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REGISTER: '/auth/register',
    ME: '/auth/me',
    CHANGE_PASSWORD: '/auth/change-password',
  },

  // ─── Users ─────────────────────────────────────────────────────────────
  USERS: {
    LIST: '/users',
    CREATE: '/users',
    STATS: '/users/stats',
    GET: (id) => `/users/${id}`,
    UPDATE: (id) => `/users/${id}`,
    DELETE: (id) => `/users/${id}`,
  },

  // ─── Suppliers ─────────────────────────────────────────────────────────
  SUPPLIERS: {
    LIST: '/suppliers',
    CREATE: '/suppliers',
    GET: (id) => `/suppliers/${id}`,
    UPDATE: (id) => `/suppliers/${id}`,
    DELETE: (id) => `/suppliers/${id}`,
  },

  // ─── Customers ─────────────────────────────────────────────────────────
  CUSTOMERS: {
    LIST: '/customers',
    CREATE: '/customers',
    GET: (id) => `/customers/${id}`,
    UPDATE: (id) => `/customers/${id}`,
    DELETE: (id) => `/customers/${id}`,
  },

  // ─── Materials ─────────────────────────────────────────────────────────
  MATERIALS: {
    LIST: '/materials',
    CREATE: '/materials',
    GET: (id) => `/materials/${id}`,
    UPDATE: (id) => `/materials/${id}`,
    DELETE: (id) => `/materials/${id}`,
  },

  // ─── GRN ──────────────────────────────────────────────────────────────
  GRN: {
    LIST: '/grn',
    CREATE: '/grn',
    GET: (id) => `/grn/${id}`,
    UPDATE: (id) => `/grn/${id}`,
    DELETE: (id) => `/grn/${id}`,
  },

  // ─── Returns ──────────────────────────────────────────────────────────
  RETURNS: {
    LIST: '/returns',
    CREATE: '/returns',
    GET: (id) => `/returns/${id}`,
    UPDATE: (id) => `/returns/${id}`,
    DELETE: (id) => `/returns/${id}`,
  },

  // ─── Issuing ──────────────────────────────────────────────────────────
  ISSUING: {
    LIST: '/issuing',
    CREATE: '/issuing',
    GET: (id) => `/issuing/${id}`,
    UPDATE: (id) => `/issuing/${id}`,
    DELETE: (id) => `/issuing/${id}`,
  },

  // ─── Inventory ────────────────────────────────────────────────────────
  INVENTORY: {
    LIST: '/inventory',
    LOW_STOCK: '/inventory/low-stock',
  },

  // ─── Approvals ────────────────────────────────────────────────────────
  APPROVALS: {
    PENDING: '/approvals/pending',
    MY_PENDING: '/approvals/pending/me',
    HISTORY: '/approvals/history',
    APPROVE: (id) => `/approvals/${id}/approve`,
    REJECT: (id) => `/approvals/${id}/reject`,
    CONFIG: '/approvals/config',
  },
  // ─── Issuing ──────────────────────────────────────────────────────────
ISSUING: {
  LIST: '/issuing',
  CREATE: '/issuing',
  GET: (id) => `/issuing/${id}`,
  UPDATE: (id) => `/issuing/${id}`,
  DELETE: (id) => `/issuing/${id}`,
  RECEIVABLES: '/issuing/receivables',
  PAYMENTS: (id) => `/issuing/${id}/payments`,
  UPLOAD_PROOF: '/issuing/upload-proof',
},

}

export default ENDPOINTS