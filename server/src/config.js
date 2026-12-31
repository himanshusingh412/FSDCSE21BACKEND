const required = ['MONGO_URI', 'JWT_SECRET'];

export function loadConfig(env = process.env) {
  const missing = required.filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }
  return {
    port: env.PORT || 5007,
    mongoUri: env.MONGO_URI,
    jwtSecret: env.JWT_SECRET,
    trustProxy: env.TRUST_PROXY === '1',
    clientIpHeader: env.CLIENT_IP_HEADER || null,
  };
}
