import { Link } from 'react-router-dom';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';

interface InfoPageSection {
  title: string;
  body: string;
  points?: string[];
}

interface InfoPageLink {
  label: string;
  to: string;
}

interface InfoPageProps {
  eyebrow: string;
  title: string;
  description: string;
  sections: InfoPageSection[];
  links?: InfoPageLink[];
}

export function InfoPage({ eyebrow, title, description, sections, links = [] }: InfoPageProps) {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="container mx-auto px-4 pb-16 pt-24">
        <div className="mx-auto max-w-4xl space-y-10">
          <header className="space-y-3">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">{eyebrow}</p>
            <h1 className="text-4xl font-semibold text-foreground">{title}</h1>
            <p className="max-w-3xl text-lg text-muted-foreground">{description}</p>
          </header>

          {links.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {links.map((link) => (
                <Button key={link.to} asChild variant="outline">
                  <Link to={link.to}>{link.label}</Link>
                </Button>
              ))}
            </div>
          )}

          <div className="space-y-5">
            {sections.map((section) => (
              <section key={section.title} className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h2 className="text-xl font-semibold text-foreground">{section.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{section.body}</p>
                {section.points && section.points.length > 0 && (
                  <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                    {section.points.map((point) => (
                      <li key={point}>- {point}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
