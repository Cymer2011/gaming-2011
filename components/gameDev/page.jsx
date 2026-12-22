"use client";

import Link from "next/link";
import Gamepad3D from "@/components/Gamepad3D";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const GameDev = () => {
  const { t } = useLanguage();
  return (
    <div className='relative z-0 isolate grid min-h-[520px] scroll-mt-24 items-start gap-2 overflow-visible lg:grid-cols-[0.9fr_1.1fr]'>
        <div className='relative z-10 order-2 flex w-full flex-col gap-8 py-8 lg:order-1 lg:w-[92%]'>
            <div className='flex flex-col gap-6'>
            <h2 className='text-[#E87D0E]'>{t("hero.kicker")}</h2>
            <h1 className='max-w-[460px] text-4xl font-bold leading-tight'>{t("hero.title")}</h1>
            <p className='max-w-[420px] text-gray-300'>{t("hero.body")}</p>
            </div>
            <Link href='/portfolio' className='bg-[#DC7000] border transition-all duration-300 border-[#DC7000] hover:bg-transparent hover:text-[#DC7000] inline-block p-3 px-4 rounded-3xl w-fit'>{t("hero.cta")}</Link>
        </div>
        <div className='relative z-0 order-1 mx-auto w-full max-w-[560px] overflow-visible lg:order-2'>
          <Gamepad3D />
        </div>
    </div>
  )
}

export default GameDev
