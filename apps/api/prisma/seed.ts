import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const candidateProfiles = [
  {
    firstName: "Alex",
    lastName: "Rivera",
    title: "Full Stack Developer",
    location: "Austin, TX",
    skills: ["TypeScript", "React", "Node.js", "PostgreSQL"],
    bio: "Full stack developer with 6 years of experience building scalable web applications for startups and mid-size teams.",
    videoUrl: "https://example.com/videos/alex-rivera.mp4",
  },
  {
    firstName: "Jordan",
    lastName: "Chen",
    title: "Frontend Engineer",
    location: "San Francisco, CA",
    skills: ["React", "TypeScript", "CSS", "Vite"],
    bio: "Frontend engineer focused on accessible UI, design systems, and fast product iteration.",
    videoUrl: "https://example.com/videos/jordan-chen.mp4",
  },
  {
    firstName: "Maya",
    lastName: "Patel",
    title: "Backend Engineer",
    location: "Chicago, IL",
    skills: ["Node.js", "PostgreSQL", "Prisma", "Express"],
    bio: "Backend engineer who enjoys API design, data modeling, and making services easy to operate.",
    videoUrl: "https://example.com/videos/maya-patel.mp4",
  },
  {
    firstName: "Sam",
    lastName: "Okoye",
    title: "Product Designer",
    location: "New York, NY",
    skills: ["Figma", "User Research", "Prototyping", "Design Systems"],
    bio: "Product designer who partners closely with engineers to ship clear, usable hiring experiences.",
    videoUrl: "https://example.com/videos/sam-okoye.mp4",
  },
  {
    firstName: "Riley",
    lastName: "Thompson",
    title: "Data Analyst",
    location: "Denver, CO",
    skills: ["SQL", "Python", "Looker", "Excel"],
    bio: "Data analyst with a background in marketplace metrics, funnel analysis, and hiring dashboards.",
    videoUrl: "https://example.com/videos/riley-thompson.mp4",
  },
  {
    firstName: "Priya",
    lastName: "Nair",
    title: "Mobile Engineer",
    location: "Seattle, WA",
    skills: ["React Native", "TypeScript", "iOS", "Android"],
    bio: "Mobile engineer who has shipped consumer apps used by hundreds of thousands of people.",
    videoUrl: "https://example.com/videos/priya-nair.mp4",
  },
  {
    firstName: "Chris",
    lastName: "Nguyen",
    title: "DevOps Engineer",
    location: "Remote",
    skills: ["Docker", "AWS", "CI/CD", "Terraform"],
    bio: "DevOps engineer focused on reliable deployments, developer experience, and production observability.",
    videoUrl: "https://example.com/videos/chris-nguyen.mp4",
  },
  {
    firstName: "Elena",
    lastName: "Garcia",
    title: "Engineering Manager",
    location: "Boston, MA",
    skills: ["People Management", "Agile", "TypeScript", "Hiring"],
    bio: "Engineering manager who still writes code and cares about building teams with strong communication.",
    videoUrl: "https://example.com/videos/elena-garcia.mp4",
  },
  {
    firstName: "Noah",
    lastName: "Williams",
    title: "Machine Learning Engineer",
    location: "Atlanta, GA",
    skills: ["Python", "PyTorch", "NLP", "AWS"],
    bio: "ML engineer interested in applied NLP, ranking, and turning research into production features.",
    videoUrl: "https://example.com/videos/noah-williams.mp4",
  },
  {
    firstName: "Avery",
    lastName: "Brooks",
    title: "QA Engineer",
    location: "Portland, OR",
    skills: ["Playwright", "Cypress", "TypeScript", "Test Strategy"],
    bio: "QA engineer who builds automated coverage and helps teams catch issues before customers do.",
    videoUrl: "https://example.com/videos/avery-brooks.mp4",
  },
  {
    firstName: "Luis",
    lastName: "Martinez",
    title: "Security Engineer",
    location: "Miami, FL",
    skills: ["AppSec", "OAuth", "Python", "Threat Modeling"],
    bio: "Security engineer who partners with product teams to make authentication and data handling safer.",
    videoUrl: "https://example.com/videos/luis-martinez.mp4",
  },
  {
    firstName: "Hannah",
    lastName: "Kim",
    title: "Technical Recruiter",
    location: "Los Angeles, CA",
    skills: ["Sourcing", "Interviewing", "ATS", "Stakeholder Management"],
    bio: "Technical recruiter who has hired engineers across frontend, backend, and data roles.",
    videoUrl: "https://example.com/videos/hannah-kim.mp4",
  },
];

async function main() {
  await prisma.candidateProfile.deleteMany();
  await prisma.candidateProfile.createMany({ data: candidateProfiles });

  const count = await prisma.candidateProfile.count();
  console.log(`Seeded ${count} candidate profiles.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
