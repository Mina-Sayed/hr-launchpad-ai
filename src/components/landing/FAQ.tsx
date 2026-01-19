import { motion } from 'framer-motion';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const faqs = [
  {
    question: 'How does the AI resume analysis work?',
    answer: 'Our AI uses advanced natural language processing to extract key information from resumes including skills, work experience, education, and achievements. It then generates a comprehensive summary and scores candidates based on configurable criteria.',
  },
  {
    question: 'What file formats are supported for CV uploads?',
    answer: 'We support PDF and DOC/DOCX formats. PDFs are recommended for best results as they preserve formatting. Maximum file size is 10MB per resume.',
  },
  {
    question: 'How are AI credits consumed?',
    answer: 'Each AI action uses a specific number of credits: Resume Analysis uses 10 credits, Job Matching uses 5 credits per candidate, and Interview Question generation uses 8 credits. Credits reset monthly based on your billing cycle.',
  },
  {
    question: 'Can I invite my team members?',
    answer: 'Yes! You can invite team members via email and assign roles (Owner, HR Manager, Recruiter, Viewer). Role-based access control ensures everyone has appropriate permissions.',
  },
  {
    question: 'Is my data secure?',
    answer: 'Absolutely. We use enterprise-grade encryption, row-level security policies, and comply with GDPR. Your candidate data is never shared with third parties or used to train AI models.',
  },
  {
    question: 'Can I cancel my subscription anytime?',
    answer: 'Yes, you can cancel anytime. Your subscription will remain active until the end of your billing period. Unused credits do not roll over to the next month.',
  },
];

export function FAQ() {
  return (
    <section id="faq" className="py-24">
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto text-center mb-16">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl md:text-4xl font-display font-bold mb-4"
          >
            Frequently Asked Questions
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-lg text-muted-foreground"
          >
            Everything you need to know about HireAI
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-3xl mx-auto"
        >
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`}>
                <AccordionTrigger className="text-left">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
    </section>
  );
}
