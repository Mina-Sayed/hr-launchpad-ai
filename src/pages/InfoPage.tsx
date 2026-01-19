import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

interface InfoPageProps {
  title: string;
  description: string;
}

export function InfoPage({ title, description }: InfoPageProps) {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="container mx-auto px-4 py-16">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-semibold mb-4">{title}</h1>
          <p className="text-lg text-muted-foreground">{description}</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
