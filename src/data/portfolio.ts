export type PortfolioEntry = {
  title: string;
  year?: string;
  description: string;
  url?: string;
  tags?: string[];
};

export const PORTFOLIO: PortfolioEntry[] = [
  {
    title: "Wallette",
    description: "Personal finance management app. Open source.",
    url: "https://wallette.id",
  },
  {
    title: "WyVPN",
    description: "Alternative OpenVPN client built in Rust. Fast and lightweight.",
    url: "https://github.com/adithyaharun/wyvpn",
  },
  {
    title: "FoxBiz ERP",
    year: "2020-2024",
    description: "Designed the technical specification for a SaaS ERP serving three client companies.",
  },
  {
    title: "Fenny Online",
    year: "2020-2024",
    description: "Led development of an e-commerce site with 19,000 monthly unique visitors, integrated with Odoo ERP.",
  },
  {
    title: "Jatayoo e-KYC",
    year: "2020-2024",
    description: "Video call SDK in Java and Node.js for identity verification, with on-demand recording.",
  },
  {
    title: "Oya no Igen",
    year: "2020-2024",
    description: "Learning platform for Japanese users. Flutter app, Laravel backend, in-app payments.",
  },
  {
    title: "Sepatu Teknologi",
    year: "2022",
    description: "Rebuilt a monolithic commerce backend as NestJS and Go microservices.",
  },
  {
    title: "LestariDiskon",
    year: "2017-2020",
    description: "iOS merchant directory for BPR Lestari, a Bali rural bank. Built in Swift.",
  },
  {
    title: "SIPADU",
    year: "2017-2020",
    description: "Civil administration system in Laravel, used by several local governments.",
  },
  {
    title: "Lestari e-KYC",
    year: "2017-2020",
    description: "Reusable video call SDK for identity verification, built on Jitsi Meet.",
  },
  {
    title: "GISMaker",
    year: "2019",
    description: "Geographic information system built with Laravel and Google Maps. Copyright registered.",
  },
];
