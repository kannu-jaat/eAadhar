import { useState, useCallback, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { usePersistedState } from '@/hooks/usePersistedState';
import {
  Shield, Loader2, Download, Printer, RotateCcw, Fingerprint, FileText, X,
  ArrowLeftRight, ChevronDown, FileImage, ArrowLeft,
} from 'lucide-react';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { FileUpload } from '@/components/FileUpload';
import { PasswordInput } from '@/components/PasswordInput';
import { ManualCropControls } from '@/components/ManualCropControls';
import { QuickOptions } from '@/components/QuickOptions';
import { AdvancedDrawer } from '@/components/AdvancedDrawer';
import { ThemeToggle } from '@/components/ThemeToggle';
import { InstallButton } from '@/components/InstallButton';
import { PrintPreview } from '@/components/PrintPreview';
import { PresetSelector, type PresetValue } from '@/components/PresetSelector';
import { toast } from '@/hooks/use-toast';
import { DEFAULT_LAYOUT, type PrintLayout } from '@/components/PrintLayoutControls';
import { DEFAULT_CARD_SIZE, type CardOutputSize } from '@/components/CardSizeControls';
import {
  checkIfPasswordProtected,
  loadPdf,
  processPdf,
  generatePrintPdf,
  cropFromCanvas,
  defaultCropFor,
  type ProcessingResult,
  type CropRegion,
} from '@/lib/pdf-processor';
import { DOC_META, type DocType } from '@/lib/doc-detector';

type AppState = 'idle' | 'checking' | 'needs-password' | 'processing' | 'preview' | 'manual-crop';

interface CropToolProps {
  docType: DocType;
}

const CropTool = ({ docType }: CropToolProps) => {
  const navigate = useNavigate();
  const meta = DOC_META[docType];
  const ns = `tool.${docType}`;
  const initialCropForType = defaultCropFor(docType);

  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<AppState>('idle');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessingResult | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showBorder, setShowBorder] = usePersistedState<boolean>(`${ns}.showBorder`, false);
  const [roundedCorners, setRoundedCorners] = usePersistedState<boolean>(`${ns}.roundedCorners`, false);
  const [crop, setCrop] = useState<CropRegion>(initialCropForType);
  const [layout, setLayout] = usePersistedState<PrintLayout>(`${ns}.layout`, DEFAULT_LAYOUT);
  const [cardSize, setCardSize] = usePersistedState<CardOutputSize>(`${ns}.cardSize`, DEFAULT_CARD_SIZE);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [swapped, setSwapped] = useState(false);

  // Reset transient state when switching tool routes
  useEffect(() => {
    setFile(null);
    setState('idle');
    setResult(null);
    setCrop(initialCropForType);
    setSwapped(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docType]);

  const display = useMemo(() => {
    if (!result) return null;
    if (swapped && result.backImage) {
      return { frontImage: result.backImage, backImage: result.frontImage };
    }
    return { frontImage: result.frontImage, backImage: result.backImage };
  }, [result, swapped]);

  const pdfOptions = {
    showBorder,
    roundedCorners,
    gap: layout.gap,
    marginTop: layout.marginTop,
    marginLeft: layout.marginLeft,
    autoCenter: layout.autoCenter,
  };

  const reprocessWithOptions = useCallback((
    canvas: HTMLCanvasElement,
    cropRegion: CropRegion,
    rounded: boolean,
    outputSize?: { width: number; height: number }
  ) => {
    const sz = outputSize ?? { width: cardSize.width, height: cardSize.height };
    setResult({
      docType,
      frontImage: cropFromCanvas(canvas, 'front', cropRegion, rounded, undefined, sz),
      backImage: cropFromCanvas(canvas, 'back', cropRegion, rounded, undefined, sz),
      fullPageCanvas: canvas,
    });
  }, [cardSize, docType]);

  const applyPreset = useCallback((p: PresetValue) => {
    setLayout(p.layout);
    setShowBorder(p.showBorder);
    setRoundedCorners(p.roundedCorners);
    if (result?.fullPageCanvas) {
      reprocessWithOptions(result.fullPageCanvas, crop, p.roundedCorners);
    }
    toast({ title: 'Preset applied' });
  }, [result, crop, reprocessWithOptions, setLayout, setShowBorder, setRoundedCorners]);

  const handleFileSelect = useCallback(async (selectedFile: File) => {
    setFile(selectedFile);
    setPasswordError(null);
    setState('checking');
    try {
      const isProtected = await checkIfPasswordProtected(selectedFile);
      if (isProtected) {
        setState('needs-password');
      } else {
        setState('processing');
        const pdf = await loadPdf(selectedFile);
        const initialCrop = defaultCropFor(docType);
        setCrop(initialCrop);
        const processed = await processPdf(pdf, docType, initialCrop, false);
        setResult(processed);
        setState('preview');
      }
    } catch {
      setState('idle');
      setFile(null);
      setPasswordError('Invalid PDF file. Please try again.');
    }
  }, [docType]);

  const handlePasswordSubmit = useCallback(async (password: string) => {
    if (!file) return;
    setPasswordError(null);
    setState('processing');
    try {
      const pdf = await loadPdf(file, password);
      const initialCrop = defaultCropFor(docType);
      setCrop(initialCrop);
      const processed = await processPdf(pdf, docType, initialCrop, false);
      setResult(processed);
      setState('preview');
    } catch (error: any) {
      if (error?.name === 'PasswordException') {
        setPasswordError('Incorrect password. Please try again.');
      } else {
        setPasswordError('Failed to process PDF. Please try again.');
      }
      setState('needs-password');
    }
  }, [file, docType]);

  const handleRoundedToggle = useCallback((enabled: boolean) => {
    setRoundedCorners(enabled);
    if (result?.fullPageCanvas) {
      reprocessWithOptions(result.fullPageCanvas, crop, enabled);
    }
  }, [result, crop, reprocessWithOptions, setRoundedCorners]);

  const createPdfBlob = useCallback(() => {
    if (!result || !display) return null;
    return generatePrintPdf(display.frontImage, display.backImage, pdfOptions);
  }, [result, display, pdfOptions]);

  const stamp = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  };

  const handleDownloadPdf = useCallback(() => {
    if (!result) return;
    setIsGenerating(true);
    try {
      const blob = createPdfBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const typeLabel = meta.label.replace(/\s+/g, '');
      a.download = `IDSevaCrop-${typeLabel}-${stamp()}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsGenerating(false);
    }
  }, [createPdfBlob, result, meta]);

  /** Render both cards onto a single A4-proportioned JPG sheet. */
  const handleDownloadJpg = useCallback(async () => {
    if (!display) return;
    setIsGenerating(true);
    try {
      // A4 at ~200 DPI
      const DPI = 200;
      const mmToPx = (mm: number) => Math.round((mm / 25.4) * DPI);
      const pageW = mmToPx(210);
      const pageH = mmToPx(297);
      const cardW = mmToPx(90.6);
      const cardH = mmToPx(58.98);
      const gap = mmToPx(layout.gap);
      const top = mmToPx(layout.marginTop);

      const canvas = document.createElement('canvas');
      canvas.width = pageW;
      canvas.height = pageH;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, pageW, pageH);

      const hasBack = !!display.backImage;
      const totalW = hasBack ? cardW * 2 + gap : cardW;
      const startX = layout.autoCenter ? Math.round((pageW - totalW) / 2) : mmToPx(layout.marginLeft);

      const drawImg = (src: string, x: number) =>
        new Promise<void>((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            ctx.drawImage(img, x, top, cardW, cardH);
            if (showBorder) {
              ctx.strokeStyle = '#969696';
              ctx.setLineDash([6, 6]);
              ctx.lineWidth = 1;
              ctx.strokeRect(x, top, cardW, cardH);
              ctx.setLineDash([]);
            }
            resolve();
          };
          img.onerror = reject;
          img.src = src;
        });

      await drawImg(display.frontImage, startX);
      if (hasBack && display.backImage) {
        await drawImg(display.backImage, startX + cardW + gap);
      }

      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      const a = document.createElement('a');
      a.href = dataUrl;
      const typeLabel = meta.label.replace(/\s+/g, '');
      a.download = `IDSevaCrop-${typeLabel}-${stamp()}.jpg`;
      a.click();
    } finally {
      setIsGenerating(false);
    }
  }, [display, layout, showBorder, meta]);

  const handlePrint = useCallback(() => {
    const blob = createPdfBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = url;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      iframe.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
        URL.revokeObjectURL(url);
      }, 1000);
    };
  }, [createPdfBlob]);

  const handleReset = useCallback(() => {
    setFile(null);
    setState('idle');
    setResult(null);
    setPasswordError(null);
    setCrop(initialCropForType);
    setSwapped(false);
  }, [initialCropForType]);

  const handleResetSettings = useCallback(() => {
    setRoundedCorners(false);
    setShowBorder(false);
    setLayout(DEFAULT_LAYOUT);
    setCardSize(DEFAULT_CARD_SIZE);
    if (result?.fullPageCanvas) {
      reprocessWithOptions(result.fullPageCanvas, crop, false, {
        width: DEFAULT_CARD_SIZE.width,
        height: DEFAULT_CARD_SIZE.height,
      });
    }
  }, [result, crop, reprocessWithOptions, setRoundedCorners, setShowBorder, setLayout, setCardSize]);

  const handleManualCrop = useCallback(() => setState('manual-crop'), []);
  const handleApplyCrop = useCallback(() => {
    if (!result?.fullPageCanvas) return;
    reprocessWithOptions(result.fullPageCanvas, crop, roundedCorners);
    setState('preview');
  }, [result, crop, roundedCorners, reprocessWithOptions]);
  const handleResetCrop = useCallback(() => setCrop(initialCropForType), [initialCropForType]);

  const isPreview = state === 'preview' && result;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isPreview) return;
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === 'p') { e.preventDefault(); handlePrint(); }
      else if (meta && e.key.toLowerCase() === 's') { e.preventDefault(); handleDownloadPdf(); }
      else if (e.key === 'Escape' && advancedOpen) setAdvancedOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPreview, advancedOpen, handlePrint, handleDownloadPdf]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border/60 bg-card/80 backdrop-blur-xl sticky top-0 z-20">
        <div className="max-w-[1400px] mx-auto px-3 sm:px-5 py-2 flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 min-w-0 hover:opacity-80 transition-opacity"
            aria-label="Back to home"
          >
            <div className="h-8 w-8 rounded-lg gradient-primary flex items-center justify-center shadow-md shadow-primary/20 shrink-0">
              <Fingerprint className="h-4 w-4 text-primary-foreground" />
            </div>
            <h1 className="text-sm sm:text-base font-bold text-foreground tracking-tight truncate">
              IDSeva Crop
            </h1>
          </button>
          <span className="hidden md:inline-flex text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
            {meta.label} Tool
          </span>

          {file && (
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted/60 border border-border/60 max-w-xs">
              <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="text-xs text-foreground truncate font-medium">{file.name}</span>
              <button onClick={handleReset} aria-label="Remove file" className="ml-1 text-muted-foreground hover:text-destructive transition-colors">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="flex-1" />

          <div className="flex items-center gap-1.5">
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted-foreground bg-accent/10 px-2.5 py-1 rounded-md border border-accent/20">
              <Shield className="h-3 w-3 text-accent" />
              <span className="font-medium">Browser-only</span>
            </div>

            {isPreview && (
              <>
                <Button variant="outline" size="sm" onClick={handlePrint} className="h-8 gap-1.5 hidden sm:inline-flex" title="Ctrl/Cmd + P">
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="success" size="sm" disabled={isGenerating} className="h-8 gap-1.5" title="Ctrl/Cmd + S">
                      <Download className="h-3.5 w-3.5" />
                      {isGenerating ? '…' : 'Download'}
                      <ChevronDown className="h-3 w-3 opacity-70" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Both sides · one A4 sheet
                    </DropdownMenuLabel>
                    <DropdownMenuItem onClick={handleDownloadPdf} className="gap-2 text-xs">
                      <FileText className="h-3.5 w-3.5" /> PDF
                      <span className="ml-auto text-[10px] text-muted-foreground">⌘S</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleDownloadJpg} className="gap-2 text-xs">
                      <FileImage className="h-3.5 w-3.5" /> JPG
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}

            <InstallButton compact />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {!isPreview && state !== 'manual-crop' ? (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
            {state === 'idle' && !file && (
              <section className="text-center space-y-4">
                <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                  <ArrowLeft className="h-3 w-3" /> All tools
                </Link>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/10 border border-accent/20 text-[11px] font-medium text-accent">
                  <Shield className="h-3 w-3" />
                  100% browser-only · zero uploads
                </div>
                <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground leading-[1.1]">
                  {meta.label}{' '}
                  <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                    Card Cropper
                  </span>
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
                  Upload your {meta.label} PDF — we crop the front &amp; back cards to exact ID-1 size and give you a clean A4 sheet ready to print.
                </p>
              </section>
            )}

            <section className="space-y-3">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                {state === 'idle' ? `Upload your ${meta.label} PDF` : 'Uploaded file'}
              </h2>
              <FileUpload file={file} onFileSelect={handleFileSelect} onClear={handleReset} />
            </section>

            {state === 'checking' && (
              <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span className="text-sm">Checking PDF…</span>
              </div>
            )}

            {state === 'needs-password' && (
              <PasswordInput
                onSubmit={handlePasswordSubmit}
                isLoading={false}
                error={passwordError}
                docLabel={meta.label}
                passwordHint={meta.passwordHint}
              />
            )}

            {state === 'processing' && (
              <div className="flex flex-col items-center justify-center gap-3 py-16">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Processing your PDF…</p>
              </div>
            )}

            {state === 'idle' && !file && (
              <section className="surface-card p-5 space-y-2">
                <h2 className="text-sm font-semibold text-foreground">Password hint</h2>
                <p className="text-xs text-muted-foreground">{meta.passwordHint}</p>
              </section>
            )}
          </div>
        ) : state === 'manual-crop' && result?.fullPageCanvas ? (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-4">
            <ManualCropControls
              fullPageCanvas={result.fullPageCanvas}
              crop={crop}
              onChange={setCrop}
              onApply={handleApplyCrop}
              onReset={handleResetCrop}
            />
          </div>
        ) : isPreview ? (
          <div className="max-w-[1400px] mx-auto px-3 sm:px-5 py-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 xl:col-span-9">
                <div className="lg:sticky lg:top-[60px] space-y-3">
                  <section className="surface-card p-3 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">
                        Print Preview
                      </h2>
                      <div className="flex items-center gap-1.5">
                        {result.backImage && (
                          <Button variant="outline" size="sm" onClick={() => setSwapped((s) => !s)} className="h-7 gap-1.5 text-xs" title="Swap front and back">
                            <ArrowLeftRight className="h-3 w-3" />
                            Swap
                          </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={handleReset} className="h-7 gap-1.5 text-xs border-destructive/40 text-destructive hover:bg-destructive hover:text-destructive-foreground hover:border-destructive shadow-sm">
                          <RotateCcw className="h-3 w-3" />
                          Start Over
                        </Button>
                      </div>
                    </div>

                    <PrintPreview
                      frontImage={display!.frontImage}
                      backImage={display!.backImage}
                      showBorder={showBorder}
                      roundedCorners={roundedCorners}
                      layout={layout}
                    />
                  </section>
                </div>
              </div>

              <div className="lg:col-span-4 xl:col-span-3">
                <div className="lg:sticky lg:top-[60px] space-y-3">
                  <h2 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest px-1">
                    Quick options
                  </h2>
                  <PresetSelector onApply={applyPreset} />
                  <QuickOptions
                    showBorder={showBorder}
                    onBorderToggle={setShowBorder}
                    roundedCorners={roundedCorners}
                    onRoundedToggle={handleRoundedToggle}
                    layout={layout}
                    onLayoutChange={setLayout}
                    cardSize={cardSize}
                    onCardSizeChange={(s) => {
                      setCardSize(s);
                      if (result?.fullPageCanvas) {
                        reprocessWithOptions(result.fullPageCanvas, crop, roundedCorners, { width: s.width, height: s.height });
                      }
                    }}
                    canManualCrop={!!result.fullPageCanvas}
                    onManualCrop={handleManualCrop}
                    onOpenAdvanced={() => setAdvancedOpen(true)}
                  />

                  <div className="sm:hidden flex gap-2">
                    <Button variant="outline" size="sm" onClick={handlePrint} className="flex-1 gap-1.5">
                      <Printer className="h-4 w-4" /> Print
                    </Button>
                    <Button variant="success" size="sm" onClick={handleDownloadPdf} disabled={isGenerating} className="flex-1 gap-1.5">
                      <Download className="h-4 w-4" /> PDF
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </main>

      <AdvancedDrawer
        open={advancedOpen}
        onOpenChange={setAdvancedOpen}
        layout={layout}
        onLayoutChange={setLayout}
        cardSize={cardSize}
        onCardSizeChange={(s) => {
          setCardSize(s);
          if (result?.fullPageCanvas) {
            reprocessWithOptions(result.fullPageCanvas, crop, roundedCorners, { width: s.width, height: s.height });
          }
        }}
        onResetAll={handleResetSettings}
      />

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
            </a>{' '}
            <span className="font-mono text-muted-foreground/70">@lokeshkavisth</span>
          </p>
        </div>
      </footer>
    </div>
  );
};

export default CropTool;
