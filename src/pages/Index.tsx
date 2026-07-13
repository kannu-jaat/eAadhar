import { Link } from 'react-router-dom';
import { Shield, Fingerprint, CreditCard, IdCard, ArrowRight, Layers, Users } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { InstallButton } from '@/components/InstallButton';
import { StepsGuide } from '@/components/StepsGuide';

const TOOLS = [
  {
    to: '/aadhaar',
    icon: IdCard,
    title: 'e-Aadhaar Cropper',
    desc: 'Crop front & back from your UIDAI e-Aadhaar PDF.',
    hint: 'Password: first 4 letters of name (CAPS) + birth year (YYYY)',
    gradient: 'from-primary/15 to-accent/10',
  },
  {
    to: '/pan',
    icon: CreditCard,
    title: 'e-PAN Cropper',
    desc: 'Crop the print-ready PAN card from your UTIITSL e-PAN PDF.',
    hint: 'Password: Date of Birth in DDMMYYYY',
    gradient: 'from-accent/15 to-primary/10',
  },
  {
    to: '/jan-aadhaar',
    icon: Users,
    title: 'Jan Aadhaar Cropper',
    desc: 'Crop the front & back cards from your Rajasthan Jan Aadhaar PDF.',
    hint: 'Password: 4 letters of head-of-family name (CAPS) + birth year',
    gradient: 'from-primary/15 to-accent/10',
  },
];

const Index = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border/60 bg-card/80 backdrop-blur-xl sticky top-0 z-20">
        <div className="max-w-[1400px] mx-auto px-3 sm:px-5 py-2 flex items-center gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 rounded-lg gradient-primary flex items-center justify-center shadow-md shadow-primary/20 shrink-0">
              <Fingerprint className="h-4 w-4 text-primary-foreground" />
            </div>
            <h1 className="text-sm sm:text-base font-bold text-foreground tracking-tight truncate">
              IDSeva Crop
            </h1>
          </div>
          <div className="flex-1" />
          <div className="flex items-center gap-1.5">
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted-foreground bg-accent/10 px-2.5 py-1 rounded-md border border-accent/20">
              <Shield className="h-3 w-3 text-accent" />
              <span className="font-medium">Browser-only</span>
            </div>
            <InstallButton compact />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
          <section className="text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/10 border border-accent/20 text-[11px] font-medium text-accent">
              <Shield className="h-3 w-3" />
              100% browser-only · zero uploads
            </div>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground leading-[1.1]">
              Pick your{' '}
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                ID cropper
              </span>
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
              Separate tools for Aadhaar and PAN — each tuned to that document's exact layout.
            </p>
          </section>

          <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {TOOLS.map((tool) => (
              <Link
                key={tool.to}
                to={tool.to}
                className={`group relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br ${tool.gradient} p-5 hover:border-primary/50 hover:shadow-lg transition-all`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="h-11 w-11 rounded-xl bg-card border border-border/60 flex items-center justify-center shadow-sm">
                    <tool.icon className="h-5 w-5 text-primary" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                </div>
                <h3 className="text-lg font-bold text-foreground mt-3">{tool.title}</h3>
                <p className="text-xs text-muted-foreground mt-1">{tool.desc}</p>
                <p className="text-[10px] text-muted-foreground/80 mt-3 font-mono leading-snug">{tool.hint}</p>
              </Link>
            ))}
          </section>

          <StepsGuide />

          <Link
            to="/batch"
            className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl surface-card hover:border-primary/40 hover:shadow-md transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center group-hover:bg-primary/15 transition-colors">
                <Layers className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Batch process multiple PDFs</p>
                <p className="text-[11px] text-muted-foreground">Combine many cards into one A4 — drag to reorder</p>
              </div>
            </div>
            <span className="text-xs font-medium text-primary group-hover:underline shrink-0">Open →</span>
          </Link>
        </div>
      </main>

      <footer className="border-t border-border/60 bg-card/40 mt-auto">
        <div className="max-w-[1400px] mx-auto px-3 sm:px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <Shield className="h-3 w-3 text-accent" />
            All processing happens in your browser. No data is uploaded.
          </p>
          <p className="text-[11px] text-muted-foreground">
            Built by{' '}
            <a href="https://github.com/lokeshkavisth" target="_blank" rel="noopener noreferrer" className="font-semibold text-foreground hover:text-primary transition-colors">
              Lokesh Sharma
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
