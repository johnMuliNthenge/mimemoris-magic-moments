import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useTranslation } from 'react-i18next';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  BookHeart, Users, Calendar, Sparkles, MessageCircle,
  Shield, Globe, Camera, Mic, Video, Heart, ArrowRight,
  ChevronDown, Star, Zap, Lock, Smartphone, Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useEffect, useRef, useState } from 'react';
import { APP_NAME } from '@/config/brand';

interface PublicPlan {
  id: string;
  tier: string;
  name: string;
  price_monthly: number;
  price_kes: number | null;
  daily_memory_limit: number;
  features: string[];
}

const easeOut = [0.22, 1, 0.36, 1] as const;

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: easeOut as unknown as [number, number, number, number] }
  })
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: (i: number) => ({
    opacity: 1, scale: 1,
    transition: { delay: i * 0.08, duration: 0.5, ease: easeOut as unknown as [number, number, number, number] }
  })
};

export default function Index() {
  const { t } = useTranslation();
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const [plans, setPlans] = useState<PublicPlan[]>([]);
  const [livePlatforms, setLivePlatforms] = useState<string[]>([]);

  useEffect(() => {
    supabase
      .from('subscription_plans')
      .select('id, tier, name, price_monthly, price_kes, daily_memory_limit, features')
      .eq('is_active', true)
      .order('price_monthly', { ascending: true })
      .then(({ data }) => {
        if (data) {
          setPlans(data.map((p: any) => ({
            ...p,
            features: Array.isArray(p.features) ? p.features : JSON.parse(p.features || '[]'),
          })));
        }
      });
    supabase.rpc('get_active_social_platforms').then(({ data }) => {
      if (Array.isArray(data)) setLivePlatforms(data.map((p: any) => p.platform));
    });
  }, []);

  const importChannels = [
    { key: 'whatsapp', label: 'WhatsApp', how: 'forward messages to our number' },
    { key: 'telegram', label: 'Telegram', how: 'send them to our bot' },
  ];

  const captureTypes = [
    { icon: Camera, label: 'Photos', color: 'hsl(var(--primary))' },
    { icon: Video, label: 'Videos', color: 'hsl(var(--accent))' },
    { icon: Mic, label: 'Voice Notes', color: 'hsl(var(--warning))' },
    { icon: MessageCircle, label: 'Texts', color: 'hsl(var(--collab))' },
  ];

  const features = [
    {
      icon: BookHeart,
      title: 'Capture Every Moment',
      desc: 'Text, photos, voice notes, videos — your memories deserve more than just a screenshot. Record how you truly felt.',
    },
    {
      icon: Users,
      title: 'Collaborate in Real-Time',
      desc: 'Invite friends and family to contribute to shared memories. Build your story together, not alone.',
    },
    {
      icon: Sparkles,
      title: 'Moods and Tags',
      desc: 'Tag each memory with how you felt, then find it again by mood, date or tag. Automatic mood suggestions are on the way.',
    },
    {
      icon: Calendar,
      title: 'Relive Any Day',
      desc: 'Jump back to any date and see exactly what you felt. A personal time machine for your emotions and experiences.',
    },
    {
      icon: Smartphone,
      title: 'Save from WhatsApp',
      desc: 'Link your WhatsApp or Telegram and forward a message, photo or voice note to save it as a memory. Rolling out now.',
    },
    {
      icon: Lock,
      title: 'Private by Default',
      desc: 'Only you can see your memories unless you choose to share them. You can also lock a memory until a future date.',
    },
  ];

  const howItWorks = [
    { step: '01', title: 'Try It Free', desc: 'Create your account in seconds. Your first 7 days are free, no card needed.', icon: Zap },
    { step: '02', title: 'Capture Memories', desc: 'Write, record, snap, or import from your favorite apps.', icon: Heart },
    { step: '03', title: 'Relive & Share', desc: 'Browse your timeline, share with loved ones, or keep them private.', icon: Globe },
  ];

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border/50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl gradient-warm flex items-center justify-center">
              <BookHeart className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display text-xl font-bold">{t('app_name')}</span>
          </div>
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="sm">
              <Link to="/auth">{t('login')}</Link>
            </Button>
            <Button asChild size="sm" className="gradient-warm text-primary-foreground shadow-glow">
              <Link to="/auth?mode=signup">Try Free for 7 Days</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section ref={heroRef} className="relative min-h-screen flex items-center pt-16 overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 pointer-events-none">
          <motion.div
            className="absolute top-20 left-[10%] w-72 h-72 rounded-full opacity-20"
            style={{ background: 'radial-gradient(circle, hsl(var(--primary) / 0.4), transparent)' }}
            animate={{ scale: [1, 1.2, 1], x: [0, 30, 0] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute bottom-20 right-[10%] w-96 h-96 rounded-full opacity-15"
            style={{ background: 'radial-gradient(circle, hsl(var(--accent) / 0.4), transparent)' }}
            animate={{ scale: [1.2, 1, 1.2], y: [0, -40, 0] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, hsl(var(--warning) / 0.3), transparent)' }}
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
          />
        </div>

        <motion.div style={{ y: heroY, opacity: heroOpacity }} className="container mx-auto px-4 relative">
          <div className="text-center max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-8"
            >
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">Free for 7 days, no card needed</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.8, ease: "easeOut" }}
              className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-tight mb-6"
            >
              Your Life.{' '}
              <span className="text-gradient">Your Memories.</span>
              <br />
              <span className="text-muted-foreground text-4xl sm:text-5xl lg:text-6xl">Beautifully Preserved.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
            >
              Stop letting precious moments slip away. Save memories as text, voice notes, photos or video,
              keep them private or share them with family, and look back on any day whenever you like.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="flex flex-col sm:flex-row gap-4 justify-center mb-12"
            >
              <Button asChild size="lg" className="gradient-warm text-primary-foreground text-lg px-10 h-14 shadow-glow rounded-xl">
                <Link to="/auth?mode=signup" className="flex items-center gap-2">
                  Start Your Free 7 Days
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="text-lg px-10 h-14 rounded-xl">
                <a href="#how-it-works">See How It Works</a>
              </Button>
            </motion.div>

            {/* Capture type pills */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8, duration: 0.6 }}
              className="flex flex-wrap justify-center gap-3"
            >
              {captureTypes.map((type, i) => (
                <motion.div
                  key={type.label}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.9 + i * 0.1, duration: 0.4 }}
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border shadow-soft"
                >
                  <type.icon className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium">{type.label}</span>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <ChevronDown className="w-6 h-6 text-muted-foreground" />
        </motion.div>
      </section>

      {/* Trial strip */}
      <section className="py-8 border-y border-border bg-card/50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            {[
              { title: '7 days free', label: 'Every feature, from the day you sign up' },
              { title: 'No card needed', label: 'Pick a plan only if you want to keep adding' },
              { title: 'Your memories stay', label: 'Everything you saved stays yours to view' },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-50px" }}
                variants={fadeUp}
                custom={i}
              >
                <div className="font-display text-2xl font-bold text-primary">{item.title}</div>
                <div className="text-sm text-muted-foreground">{item.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 relative">
        <div className="container mx-auto px-4">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={fadeUp}
            custom={0}
            className="text-center mb-16"
          >
            <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">Features</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
              Everything You Need to<br />
              <span className="text-gradient">Never Forget Again</span>
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              More than a journal. More than a photo album. {APP_NAME} is one private place for the moments that matter.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-50px" }}
                variants={scaleIn}
                custom={i}
              >
                <Card className="h-full group hover:shadow-glow transition-all duration-500 hover:-translate-y-1 border-border/50 bg-card/80 backdrop-blur-sm">
                  <CardContent className="p-6">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                      <feature.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="font-display text-lg font-semibold mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{feature.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 bg-secondary/30 relative">
        <div className="container mx-auto px-4">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            custom={0}
            className="text-center mb-16"
          >
            <span className="inline-block px-3 py-1 rounded-full bg-accent/10 text-accent text-sm font-medium mb-4">Simple</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
              Three Steps to<br />
              <span className="text-gradient">Preserving Your Story</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {howItWorks.map((item, i) => (
              <motion.div
                key={item.step}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                custom={i}
                className="text-center relative"
              >
                {i < 2 && (
                  <div className="hidden md:block absolute top-12 left-[60%] w-[80%] border-t-2 border-dashed border-primary/20" />
                )}
                <div className="w-24 h-24 mx-auto rounded-2xl gradient-warm flex items-center justify-center mb-6 shadow-glow relative">
                  <item.icon className="w-10 h-10 text-primary-foreground" />
                  <span className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-card border-2 border-primary text-primary text-xs font-bold flex items-center justify-center">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-display text-xl font-semibold mb-2">{item.title}</h3>
                <p className="text-muted-foreground text-sm">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Social Import Highlight */}
      <section className="py-24 relative overflow-hidden">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              custom={0}
            >
              <span className="inline-block px-3 py-1 rounded-full bg-collab/10 text-collab text-sm font-medium mb-4">Social Import</span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mb-6">
                Your Social Chats,<br />
                <span className="text-gradient">Automatically Saved</span>
              </h2>
              <p className="text-muted-foreground mb-6 leading-relaxed">
                No copy-pasting. No uploading files. Link your account once, then forward a message,
                photo or voice note to our WhatsApp number or Telegram bot, and it becomes a memory
                in your timeline.
              </p>
              <ul className="space-y-3 mb-8">
                {importChannels.map((c) => `${c.label}: ${livePlatforms.includes(c.key) ? c.how : 'coming soon'}`).map((item, i) => (
                  <motion.li
                    key={item}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true }}
                    variants={fadeUp}
                    custom={i + 1}
                    className="flex items-center gap-3"
                  >
                    <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0">
                      <Star className="w-3 h-3 text-success" />
                    </div>
                    <span className="text-sm">{item}</span>
                  </motion.li>
                ))}
              </ul>
              <Button asChild className="gradient-warm text-primary-foreground shadow-glow rounded-xl">
                <Link to="/auth?mode=signup" className="flex items-center gap-2">
                  Try It Now <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={scaleIn}
              custom={0}
              className="relative"
            >
              {/* Phone mockup */}
              <div className="relative mx-auto w-72 sm:w-80">
                <div className="bg-card rounded-[2.5rem] border-[6px] border-foreground/10 p-4 shadow-2xl">
                  <div className="w-24 h-1 bg-foreground/10 rounded-full mx-auto mb-4" />
                  <div className="space-y-3 min-h-[400px]">
                    <div className="bg-primary/10 rounded-2xl rounded-tl-sm p-3 max-w-[80%]">
                      <p className="text-xs font-medium text-primary mb-1">WhatsApp Import</p>
                      <p className="text-sm">Just had the best dinner with the family! 🎉</p>
                      <p className="text-[10px] text-muted-foreground mt-1">7:32 PM</p>
                    </div>
                    <div className="bg-accent/10 rounded-2xl rounded-tl-sm p-3 max-w-[80%]">
                      <p className="text-xs font-medium text-accent mb-1">Mood</p>
                      <p className="text-sm">😊 Happy • Family • Celebration</p>
                    </div>
                    <div className="bg-success/10 rounded-2xl rounded-tr-sm p-3 max-w-[80%] ml-auto">
                      <p className="text-xs font-medium text-success mb-1">✓ Memory Saved</p>
                      <p className="text-sm">Added to your March 5 timeline</p>
                    </div>
                    <div className="bg-collab/10 rounded-2xl rounded-tl-sm p-3 max-w-[80%]">
                      <p className="text-xs font-medium text-collab mb-1">Telegram Import</p>
                      <p className="text-sm">Road trip to the coast! 🏖️</p>
                      <p className="text-[10px] text-muted-foreground mt-1">2:15 PM</p>
                    </div>
                    <div className="bg-success/10 rounded-2xl rounded-tr-sm p-3 max-w-[80%] ml-auto">
                      <p className="text-xs font-medium text-success mb-1">✓ Memory Saved</p>
                      <p className="text-sm">Mood: Excited • Travel</p>
                    </div>
                  </div>
                </div>
                {/* Floating badges */}
                <motion.div
                  className="absolute -left-4 top-20 bg-card border border-border rounded-xl px-3 py-2 shadow-soft"
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  <span className="text-xs font-medium">📱 WhatsApp</span>
                </motion.div>
                <motion.div
                  className="absolute -right-4 top-40 bg-card border border-border rounded-xl px-3 py-2 shadow-soft"
                  animate={{ y: [0, 8, 0] }}
                  transition={{ duration: 4, repeat: Infinity }}
                >
                  <span className="text-xs font-medium">✈️ Telegram</span>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 bg-secondary/30">
        <div className="container mx-auto px-4">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            custom={0}
            className="text-center mb-12"
          >
            <span className="inline-block px-3 py-1 rounded-full bg-warning/10 text-warning text-sm font-medium mb-4">Pricing</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
              Free for 7 days, <span className="text-gradient">then pick a plan</span>
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Every new account gets 7 free days with no card needed. After that, choose a plan to keep
              adding memories. Everything you saved during the trial stays yours to view.
            </p>
          </motion.div>

          {plans.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
              {plans.map((plan, i) => {
                const isTrial = plan.tier === 'free';
                return (
                  <motion.div
                    key={plan.id}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true }}
                    variants={fadeUp}
                    custom={i}
                  >
                    <Card className={`h-full border-2 ${isTrial ? 'border-primary shadow-glow' : 'border-border/50'} bg-card/80`}>
                      <CardContent className="p-6 flex flex-col h-full">
                        <h3 className="font-display text-xl font-semibold mb-2">{plan.name}</h3>
                        <div className="mb-1">
                          {isTrial ? (
                            <span className="text-3xl font-bold">Free</span>
                          ) : (
                            <>
                              <span className="text-3xl font-bold">${plan.price_monthly}</span>
                              <span className="text-muted-foreground text-sm"> / month</span>
                            </>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mb-4">
                          {isTrial
                            ? 'For your first 7 days'
                            : plan.price_kes
                              ? `or KES ${Number(plan.price_kes).toLocaleString()} / month with M-Pesa`
                              : `${plan.daily_memory_limit} memories per day`}
                        </p>
                        <ul className="space-y-2 mb-6 flex-1">
                          {plan.features.map((f) => (
                            <li key={f} className="flex items-start gap-2 text-sm">
                              <Check className="w-4 h-4 text-success shrink-0 mt-0.5" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                        <Button asChild variant={isTrial ? 'default' : 'outline'} className={isTrial ? 'gradient-warm text-primary-foreground' : ''}>
                          <Link to="/auth?mode=signup">{isTrial ? 'Start free trial' : 'Start with 7 free days'}</Link>
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 gradient-warm opacity-5" />
        <div className="container mx-auto px-4 relative">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            custom={0}
            className="text-center max-w-2xl mx-auto"
          >
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl gradient-warm mb-8 shadow-glow">
              <Heart className="w-10 h-10 text-primary-foreground" />
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
              Your Memories Deserve<br />
              <span className="text-gradient">To Be Remembered</span>
            </h2>
            <p className="text-muted-foreground mb-10 text-lg">
              Start saving the moments that matter today. Your first 7 days are free.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="gradient-warm text-primary-foreground text-lg px-10 h-14 shadow-glow rounded-xl">
                <Link to="/auth?mode=signup" className="flex items-center gap-2">
                  Start Your Free 7 Days
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-4">No card needed for the trial. After 7 days, pick a plan to keep adding memories.</p>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 border-t border-border">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg gradient-warm flex items-center justify-center">
                <BookHeart className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-display font-bold">{t('app_name')}</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} {t('app_name')}. All rights reserved.
            </p>
            <div className="flex gap-6">
              <Link to="/auth" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Login</Link>
              <Link to="/auth?mode=signup" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Sign Up</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
