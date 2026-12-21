export default {
  agentRules: false,
  devIndicators: false,
  experimental: {
    cpus: 2,
    agentUpgrade: false,
    optimizePackageImports: ["lucide-react"],
  },
  outputFileTracingIncludes: {
    "/**": ["./problem-assets/**/*"],
  },
  serverExternalPackages: ["postgres"],
  poweredByHeader: false,
};
