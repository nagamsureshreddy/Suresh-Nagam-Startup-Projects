import mongoose from 'mongoose';

/** Add Atlas-recommended search params if missing. */
function withAtlasDefaults(uri) {
  if (!uri || typeof uri !== 'string') return uri;
  if (/retryWrites=/.test(uri) && /[?&]w=/.test(uri)) return uri;
  const joiner = uri.includes('?') ? '&' : '?';
  const parts = [];
  if (!/retryWrites=/.test(uri)) parts.push('retryWrites=true');
  if (!/[\?&]w=/.test(uri)) parts.push('w=majority');
  return parts.length ? `${uri}${joiner}${parts.join('&')}` : uri;
}

export async function connectDB(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not defined in server/.env (see server/.env.example)');
  }

  const uri = withAtlasDefaults(mongoUri.trim());
  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, {
      autoIndex: true,
      serverSelectionTimeoutMS: 20000,
      /** Helps on some Windows setups where IPv6/IPv4 resolution fails for mongodb+srv */
      family: 4
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('\n--- MongoDB connection failed ---');
    // eslint-disable-next-line no-console
    console.error(err.name, err.message);
    if (err.reason) {
      // eslint-disable-next-line no-console
      console.error('Reason:', err.reason);
    }
    // eslint-disable-next-line no-console
    console.error(`
Check:
  1) Atlas ? Network Access ? your IP (or 0.0.0.0/0) is allowed
  2) Database user + password: special chars in the password must be URL-encoded in the URI (@ ? %  # etc.)
  3) Cluster host name matches the cluster in Atlas (e.g. cluster0…mongodb.net)
  4) Internet / VPN / corporate firewall is not blocking outbound 27017 to Atlas
`);
    throw err;
  }

  // eslint-disable-next-line no-console
  console.log('MongoDB connected to:', mongoose.connection?.name || 'database');
}
