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
import { LanguageSwitch } from '@/components/growth/LanguageSwitch';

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
    { key: 'whatsapp', label: 'WhatsApp', how: t('lp_ic1') },
    { key: 'telegram', label: 'Telegram', how: t('lp_ic2') },
  ];

  const captureTypes = [
    { icon: Camera, label: t('lp_ct1'), color: 'hsl(var(--primary))' },
    { icon: Video, label: t('lp_ct2'), color: 'hsl(var(--accent))' },
    { icon: Mic, label: t('lp_ct3'), color: 'hsl(var(--warning))' },
    { icon: MessageCircle, label: t('lp_ct4'), color: 'hsl(var(--collab))' },
  ];

  const features = [
    {
      icon: BookHeart,
      title: t('lp_f1t'),
      desc: t('lp_f1d'),
    },
    {
      icon: Users,
      title: t('lp_f2t'),
      desc: t('lp_f2d'),
    },
    {
      icon: Sparkles,
      title: t('lp_f3t'),
      desc: t('lp_f3d'),
    },
    {
      icon: Calendar,
      title: t('lp_f4t'),
      desc: t('lp_f4d'),
    },
    {
      icon: Smartphone,
      title: t('lp_f5t'),
      desc: t('lp_f5d'),
    },
    {
      icon: Lock,
      title: t('lp_f6t'),
      desc: t('lp_f6d'),
    },
  ];

  const howItWorks = [
    { step: '01', title: t('lp_s1t'), desc: t('lp_s1d'), icon: Zap },
    { step: '02', title: t('lp_s2t'), desc: t('lp_s2d'), icon: Heart },
    { step: '03', title: t('lp_s3t'), desc: t('lp_s3d'), icon: Globe },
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
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitch />
            <Button asChild variant="ghost" size="sm">
              <Link to="/auth">{t('login')}</Link>
            </Button>
            <Button asChild size="sm" className="hidden sm:inline-flex gradient-warm text-primary-foreground shadow-glow">
              <Link to="/auth?mode=signup">{t('lp_nav_try')}</Link>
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
              <span className="text-sm font-medium text-primary">{t('lp_badge')}</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.8, ease: "easeOut" }}
              className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-tight mb-6"
            >
              {t('lp_h1a')}{' '}
              <span className="text-gradient">{t('lp_h1b')}</span>
              <br />
              <span className="text-muted-foreground text-4xl sm:text-5xl lg:text-6xl">{t('lp_h1c')}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
            >
              {t('lp_hero_p')}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="flex flex-col sm:flex-row gap-4 justify-center mb-12"
            >
              <Button asChild size="lg" className="gradient-warm text-primary-foreground text-lg px-10 h-14 shadow-glow rounded-xl">
                <Link to="/auth?mode=signup" className="flex items-center gap-2">
                  {t('lp_start')}
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="text-lg px-10 h-14 rounded-xl">
                <a href="#how-it-works">{t('lp_how')}</a>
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
              { title: t('lp_tr1t'), label: t('lp_tr1d') },
              { title: t('lp_tr2t'), label: t('lp_tr2d') },
              { title: t('lp_tr3t'), label: t('lp_tr3d') },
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
            <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">{t('lp_feat_tag')}</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
              {t('lp_feat_h1')}<br />
              <span className="text-gradient">{t('lp_feat_h2')}</span>
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              {t('lp_feat_p', { app: APP_NAME })}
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
            <span className="inline-block px-3 py-1 rounded-full bg-accent/10 text-accent text-sm font-medium mb-4">{t('lp_simple')}</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
              {t('lp_steps_h1')}<br />
              <span className="text-gradient">{t('lp_steps_h2')}</span>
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
              <span className="inline-block px-3 py-1 rounded-full bg-collab/10 text-collab text-sm font-medium mb-4">{t('lp_si_tag')}</span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mb-6">
                {t('lp_si_h1')}<br />
                <span className="text-gradient">{t('lp_si_h2')}</span>
              </h2>
              <p className="text-muted-foreground mb-6 leading-relaxed">
                {t('lp_si_p')}
              </p>
              <ul className="space-y-3 mb-8">
                {importChannels.map((c) => `${c.label}: ${livePlatforms.includes(c.key) ? c.how : t('lp_soon')}`).map((item, i) => (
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
                  {t('lp_try_now')} <ArrowRight className="w-4 h-4" />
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
            <span className="inline-block px-3 py-1 rounded-full bg-warning/10 text-warning text-sm font-medium mb-4">{t('lp_pricing')}</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
              {t('lp_price_h1')} <span className="text-gradient">{t('lp_price_h2')}</span>
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              {t('lp_price_p')}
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
                            <span className="text-3xl font-bold">{t('lp_free')}</span>
                          ) : (
                            <>
                              <span className="text-3xl font-bold">${plan.price_monthly}</span>
                              <span className="text-muted-foreground text-sm"> {t('lp_per_month')}</span>
                            </>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mb-4">
                          {isTrial
                            ? t('lp_first7')
                            : plan.price_kes
                              ? t('lp_kes', { amount: Number(plan.price_kes).toLocaleString() })
                              : t('lp_per_day', { count: plan.daily_memory_limit })}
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
                          <Link to="/auth?mode=signup">{isTrial ? t('lp_start_trial') : t('lp_start_7')}</Link>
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
              {t('lp_cta_h1')}<br />
              <span className="text-gradient">{t('lp_cta_h2')}</span>
            </h2>
            <p className="text-muted-foreground mb-10 text-lg">
              {t('lp_cta_p')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="gradient-warm text-primary-foreground text-lg px-10 h-14 shadow-glow rounded-xl">
                <Link to="/auth?mode=signup" className="flex items-center gap-2">
                  {t('lp_start')}
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-4">{t('lp_cta_note')}</p>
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
              © {new Date().getFullYear()} {t('app_name')}. {t('lp_rights')}
            </p>
            <div className="flex gap-6">
              <Link to="/auth" className="text-sm text-muted-foreground hover:text-foreground transition-colors">{t('login')}</Link>
              <Link to="/auth?mode=signup" className="text-sm text-muted-foreground hover:text-foreground transition-colors">{t('lp_signup')}</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
