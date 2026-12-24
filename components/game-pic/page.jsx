"use client"
import Image from 'next/image'
import React from 'react'
import { styles } from '../main-page/page'
import ScrollReveal from '@/components/ScrollReveal'
import Link from 'next/link'
import { useLanguage } from '@/components/i18n/LanguageProvider'

const projectImages = [
  { src: '/gaming-room.png', width: 382, height: 223 },
  { src: '/gaming-comp.png', width: 382, height: 223 },
  { src: '/comp.png', width: 352, height: 223 },
  { src: '/play.png', width: 246, height: 223 },
  { src: '/games.png', width: 401, height: 223 },
  { src: '/game-part.png', width: 469, height: 223 },
]

const GameImg = () => {
  const { t } = useLanguage();
  return (
    <div style={{textAlign:'center',marginTop:'50px',textShadow: '0 6px 10px rgba(0, 0, 0, 0.2)',}}>
        <div style={{textAlign:'center',marginTop:'50px',textShadow: '0 6px 10px rgba(0, 0, 0, 0.2)',}}>
        <h2 style={styles.heading}>{t("projects.title")}</h2>
           <p>{t("projects.body")}</p>
        </div>
        <div className="mt-12 mb-10 flex flex-wrap justify-center gap-3">
           {projectImages.map((image, index) => (
             <ScrollReveal key={image.src} delay={index * 80} className="flex max-w-full">
               <Image src={image.src} width={image.width} height={image.height} alt={t("projects.concept")} className="h-auto max-w-full rounded-lg" />
             </ScrollReveal>
           ))}
        </div>
        <Link href="/portfolio" className="mb-20 inline-block bg-gray-900 border text-md border-gray-900 transition-all duration-500 hover:bg-transparent hover:border-white p-2 hover:text-[#E87D0E] px-6 rounded-xl">
          {t("projects.all")}
        </Link>
    </div>
  )
}

export default GameImg;
