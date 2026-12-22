"use client"
import Image from 'next/image'
import React from 'react'
import { styles } from '../main-page/page'
import ScrollReveal from '@/components/ScrollReveal'
import { useLanguage } from '@/components/i18n/LanguageProvider'

const services = [
  { icon: '/phone.png', width: 31, height: 31, label: 'service.prototype' },
  { icon: '/computer.png', width: 33, height: 33, label: 'service.netcode' },
  { icon: '/ps4.png', width: 40, height: 40, label: 'service.art' },
  { icon: '/helmet.png', width: 28, height: 32, label: 'service.xr' },
  { icon: '/ar-desing.png', width: 30, height: 24, label: 'service.qa' },
  { icon: '/3D.png', width: 32, height: 30, label: 'service.liveops' },
]


const Services = () => {
  const { t } = useLanguage();
  return (
    <div className="bg-[url(/mountain.png)] bg-cover p-10">
       <div className="container mx-auto px-4 sm:px-8 lg:px-16">
       <div className="writing">
        <div style={{textAlign:'center',marginTop:'50px',textShadow: '0 6px 10px rgba(0, 0, 0, 0.2)', display:'flex',flexDirection:'column',gap:'2vw'}}>
      <h2 style={styles.heading}>{t("services.title")}</h2>
      <p>{t("services.body")}</p>
      </div>
            
        </div>
        <div className="service-icons">
           {services.map((service, index) => (
             <ScrollReveal key={service.icon} delay={index * 80} className="service-icon">
              <Image src={service.icon} alt="" width={service.width} height={service.height} className="bg-white p-4 rounded-full" />
              <p>{t(service.label)}</p>
              <Image src="/arrow.png" alt="" width={21} height={19} />
             </ScrollReveal>
           ))}
        </div>
       </div>
    </div>
  )
}

export default Services
