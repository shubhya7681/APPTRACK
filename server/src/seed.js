// Creates a demo user with sample applications: npm run seed
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User } from './models/User.js';
import { Application } from './models/Application.js';

const DEMO = { name: 'Demo Student', email: 'demo@apptrack.dev', password: 'demo1234' };

const daysFromNow = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

const samples = [
  { company: 'Frigga Cloud', role: 'Software Developer Intern', status: 'oa', jobType: 'internship', workMode: 'remote', deadline: daysFromNow(3) },
  { company: 'Acme Analytics', role: 'Data Science Intern', status: 'applied', jobType: 'internship', workMode: 'hybrid', location: 'Pune' },
  { company: 'Nimbus Labs', role: 'Backend Intern (Node.js)', status: 'interview', jobType: 'internship', workMode: 'onsite', location: 'Bengaluru', deadline: daysFromNow(5) },
  { company: 'Orbit Systems', role: 'Frontend Intern (React)', status: 'rejected', jobType: 'internship', workMode: 'remote' },
  { company: 'Kite Fintech', role: 'Associate Software Engineer', status: 'wishlist', jobType: 'full-time', workMode: 'onsite', location: 'Mumbai', deadline: daysFromNow(10) },
  { company: 'Pixel Forge', role: 'Full Stack Intern', status: 'offer', jobType: 'internship', workMode: 'hybrid', stipend: '20,000/month' },
];

async function seed() {
  await connectDB(env.mongoUri);
  const existing = await User.findOne({ email: DEMO.email });
  if (existing) {
    await Application.deleteMany({ user: existing._id });
    await existing.deleteOne();
  }
  const user = await User.create(DEMO);
  for (const s of samples) {
    await Application.create({ ...s, user: user._id, appliedDate: s.status === 'wishlist' ? undefined : daysFromNow(-7) });
  }
  console.log(`Seeded ${samples.length} applications. Log in with ${DEMO.email} / ${DEMO.password}`);
  await disconnectDB();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
