export const ROUTER_URL = {
  PUBLIC: {
    HOME: "/",
    ABOUT: "/about",
    EMPLOYERS: "/employers",
    WORKERS: "/workers",
    HOW_IT_WORKS: "/how-it-works",
    CONTACT: "/contact",
    JOB_CATEGORIES: "/job-categories",
    JOB_CATEGORY: "/job-categories/:slug",
    PRICING: "/pricing",
    FAQ: "/faq",
    BLOG: "/blog",
    BLOG_ARTICLE: "/blog/:slug",
    PARTNERS: "/partners",
  },

  AUTH: {
    LOGIN: "/login",
  },

  ADMIN_SYSTEM: {
    ROOT: "/admin-system",
    DASHBOARD: "/admin-system/dashboard",
    USERS: "/admin-system/users",
    IDENTITY_REVIEWS: "/admin-system/identity-reviews",
    JOBS: "/admin-system/jobs",
    CASES: "/admin-system/cases",
    FINANCE: "/admin-system/finance",
    FINANCE_PAYMENTS: "/admin-system/finance/payments",
    FINANCE_TRANSACTIONS: "/admin-system/finance/transactions",
    FINANCE_REQUESTS: "/admin-system/finance/requests",
    FINANCE_EXECUTIONS: "/admin-system/finance/executions",
    FINANCE_RECEIVABLES: "/admin-system/finance/receivables",
    FINANCE_RECONCILIATION: "/admin-system/finance/reconciliation",
    SERVICE_CATEGORIES: "/admin-system/catalog/services",
    BUSINESS_POLICIES: "/admin-system/business-policies",
  },

  ADMIN_DATA: {
    ROOT: "/admin-data",
    DASHBOARD: "/admin-data/dashboard",
    JOBS: "/admin-data/jobs",
    WORKERS: "/admin-data/workers",
    EMPLOYERS: "/admin-data/employers",
    RETENTION: "/admin-data/retention",
    SUPPLY_DEMAND: "/admin-data/supply-demand",
    SERVICES: "/admin-data/services",
    URGENT_FEES: "/admin-data/urgent-fees",
    AREAS: "/admin-data/areas",
    DISPUTES: "/admin-data/disputes",
    EXPORTS: "/admin-data/exports",
    REPORTS: "/admin-data/reports",
  },

  CUSTOMER_SUPPORT: {
    ROOT: "/cskh",
    DASHBOARD: "/cskh/dashboard",
    IDENTITY_REVIEWS: "/cskh/identity-reviews",
    CASES: "/cskh/cases",
  },

  FORBIDDEN: "/403",
} as const;
