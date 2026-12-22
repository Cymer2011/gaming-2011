import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import ScrollReveal from "@/components/ScrollReveal";
import Translate from "@/components/i18n/Translate";

const faqs = [
  {
    question: "about.faq1q",
    answer: "about.faq1a",
  },
  {
    question: "about.faq2q",
    answer: "about.faq2a",
  },
  {
    question: "about.faq3q",
    answer: "about.faq3a",
  },
  {
    question: "about.faq4q",
    answer: "about.faq4a",
  },
];

const About = () => {
  return (
    <div className="mx-auto mt-20 max-w-4xl px-6">
      <ScrollReveal>
        <Translate id="about.title" as="h1" className="text-center text-4xl font-bold" />
        <Translate id="about.body" as="p" className="mt-6 text-center text-gray-300" />
      </ScrollReveal>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <ScrollReveal as="article" delay={0} className="rounded-xl border border-white/10 p-6">
          <Translate id="about.what" as="h2" className="text-xl font-semibold" />
          <Translate id="about.whatBody" as="p" className="mt-2 text-gray-400" />
        </ScrollReveal>
        <ScrollReveal as="article" delay={80} className="rounded-xl border border-white/10 p-6">
          <Translate id="about.how" as="h2" className="text-xl font-semibold" />
          <Translate id="about.howBody" as="p" className="mt-2 text-gray-400" />
        </ScrollReveal>
        <ScrollReveal as="article" delay={160} className="rounded-xl border border-white/10 p-6">
          <Translate id="about.why" as="h2" className="text-xl font-semibold" />
          <Translate id="about.whyBody" as="p" className="mt-2 text-gray-400" />
        </ScrollReveal>
      </div>

      <ScrollReveal className="mt-16">
        <Translate id="about.faq" as="h2" className="text-2xl font-bold" />
        <Accordion type="single" collapsible className="mt-4">
          {faqs.map((faq) => (
            <AccordionItem key={faq.question} value={faq.question}>
              <AccordionTrigger><Translate id={faq.question} /></AccordionTrigger>
              <AccordionContent><Translate id={faq.answer} /></AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </ScrollReveal>
    </div>
  );
};

export default About;
