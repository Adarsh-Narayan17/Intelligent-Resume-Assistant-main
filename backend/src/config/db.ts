import mongoose from 'mongoose';

const CFG = {
  RETRY: 5,
  WAIT: 3000,
  TO: 5000,
};

export async function connectDB(): Promise<void> {
  const url = process.env.MONGODB_URI;

  if (!url) {
    console.error('MONGODB_URI missing.');
    process.exit(1);
  }

  for (let i = 1; i <= CFG.RETRY; i++) {
    try {
      await mongoose.connect(url, { serverSelectionTimeoutMS: CFG.TO });
      console.log('Connected.');
      return;
    } catch (err) {
      if (i === CFG.RETRY) {
        console.error('Max retries reached.');
        throw err;
      }

      console.warn(`⚠️ Retry ${i}/${CFG.RETRY} in ${CFG.WAIT / 1000}s...`);
      await new Promise(res => setTimeout(res, CFG.WAIT));
    }
  }
}

const exit = async (sig: string) => {
  console.log(`\nStopping (${sig})...`);
  await mongoose.connection.close();
  process.exit(0);
};

process.on('SIGINT', () => exit('SIGINT'));
process.on('SIGTERM', () => exit('SIGTERM'));