import { motion } from 'framer-motion';
import { 
  FileText, 
  Users, 
  Brain, 
  BarChart3, 
  Shield, 
  Zap,
  Building2,
  CreditCard,
  Mail
} from 'lucide-react';

const features = [
  {
    icon: FileText,
    title: 'AI Resume Analyzer',
    description: 'Upload any CV and instantly extract skills, experience, education, and get an AI-generated summary with candidate scoring.',
    color: 'text-primary',
    bg: 'bg-primary/10',
  },
  {
    icon: Users,
    title: 'Smart Candidate Matching',
    description: 'Automatically rank candidates against job requirements. See match percentages and detailed reasoning for each match.',
    color: 'text-success',
    bg: 'bg-success/10',
  },
  {
    icon: Brain,
    title: 'Interview Question Generator',
    description: 'Generate tailored interview questions based on the job role and candidate background. Save hours of preparation.',
    color: 'text-info',
    bg: 'bg-info/10',
  },
  {
    icon: Building2,
    title: 'Multi-Tenant Workspaces',
    description: 'Create separate workspaces for different companies or clients. Manage teams with role-based access control.',
    color: 'text-warning',
    bg: 'bg-warning/10',
  },
  {
    icon: BarChart3,
    title: 'Analytics Dashboard',
    description: 'Track AI usage, hiring metrics, and team performance. Get insights to improve your recruitment process.',
    color: 'text-purple-500',
    bg: 'bg-purple-500/10',
  },
  {
    icon: CreditCard,
    title: 'Flexible Billing',
    description: 'Pay only for what you use with credit-based AI usage. Monthly plans include generous credit allowances.',
    color: 'text-pink-500',
    bg: 'bg-pink-500/10',
  },
];

export function Features() {
  return (
    <section id="features" className="py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        {/* Section header */}
        <div className="max-w-2xl mx-auto text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent border border-border mb-4"
          >
            <Zap className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">Powerful Features</span>
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-display font-bold mb-4"
          >
            Everything You Need to Hire Smarter
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-lg text-muted-foreground"
          >
            A complete AI-powered recruitment toolkit built for modern HR teams
          </motion.p>
        </div>

        {/* Features grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="bg-card rounded-xl p-6 border border-border hover:shadow-lg transition-shadow duration-300"
            >
              <div className={`w-12 h-12 rounded-lg ${feature.bg} flex items-center justify-center mb-4`}>
                <feature.icon className={`w-6 h-6 ${feature.color}`} />
              </div>
              <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
