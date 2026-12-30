interface SponsorItem {
  name: string;
  href: string;
  avatar: string;
  isOrg?: boolean;
}

interface SponsorTier {
  title: string;
  avatarClass: string;
  showName?: boolean;
  sponsors: SponsorItem[];
}

const SPONSOR_TIERS: SponsorTier[] = [
  {
    title: "Special",
    avatarClass: "w-28 h-28",
    showName: true,
    sponsors: [
      {
        name: "GCC",
        href: "https://www.gccofficial.org/",
        avatar: "/images/sponsors/gcc.png",
        isOrg: true,
      },
      {
        name: "Lody",
        href: "https://lody.ai",
        avatar: "/images/lody.png",
        isOrg: true,
      },
    ],
  },
  {
    title: "Diamond",
    avatarClass: "w-24 h-24",
    showName: true,
    sponsors: [
      {
        name: "ElevenLabs",
        href: "https://elevenlabs.io",
        avatar: "/images/sponsors/elevenlabs.webp",
        isOrg: true,
      },
      {
        name: "Moises.ai",
        href: "https://moises.ai",
        avatar: "/images/sponsors/moises-ai.webp",
        isOrg: true,
      },
    ],
  },
  {
    title: "Gold",
    avatarClass: "w-20 h-20",
    showName: true,
    sponsors: [
      {
        name: "Michael Hahn",
        href: "https://github.com/mwildehahn",
        avatar: "/images/sponsors/mwildehahn.webp",
      },
      {
        name: "Macro",
        href: "https://macro.com",
        avatar: "/images/sponsors/macro-inc.webp",
        isOrg: true,
      },
      {
        name: "Eirik Hoem",
        href: "https://www.linkedin.com/in/eirikhm/",
        avatar: "/images/sponsors/eirikhm.webp",
      },
      {
        name: "Tana, Inc.",
        href: "https://www.tana.inc",
        avatar: "/images/sponsors/tanainc.webp",
        isOrg: true,
      },
    ],
  },
  {
    title: "Silver",
    avatarClass: "w-16 h-16",
    showName: true,
    sponsors: [
      {
        name: "xyflow",
        href: "https://xyflow.com",
        avatar: "/images/sponsors/xyflow.webp",
        isOrg: true,
      },
    ],
  },
  {
    title: "Backer",
    avatarClass: "w-11 h-11",
    showName: false,
    sponsors: [
      {
        name: "betalyra",
        href: "https://betalyra.com",
        avatar: "/images/sponsors/betalyra.webp",
        isOrg: true,
      },
      {
        name: "tyxu",
        href: "https://github.com/xtyxtyx",
        avatar: "/images/sponsors/xtyxtyx.webp",
      },
      {
        name: "TinsFox",
        href: "https://github.com/TinsFox",
        avatar: "/images/sponsors/TinsFox.webp",
      },
      {
        name: "Felix",
        href: "https://github.com/Sir-Didymus",
        avatar: "/images/sponsors/Sir-Didymus.webp",
      },
    ],
  },
];

export default function Sponsors() {
  return (
    <section className="px-5 md:px-15 mt-32 z-10 relative">
      <div className="text-center mb-12">
        <h2
          className="text-4xl md:text-5xl not-italic font-bold bg-clip-text mb-4 bg-blue-green text-fill-transparent"
          style={{ lineHeight: 1.5 }}
        >
          Sponsors
        </h2>
        <p className="text-zinc-400 text-base md:text-lg max-w-2xl mx-auto">
          Loro is open source and made possible by the generous support of our sponsors.
        </p>
      </div>

      <div className="relative max-w-5xl mx-auto bg-zinc-900/40 backdrop-blur-sm border border-zinc-800/60 rounded-2xl p-8 md:p-12 space-y-10">
        {SPONSOR_TIERS.map((tier) => (
          <div key={tier.title} className="text-center">
            <h3 className="text-lg font-medium text-zinc-400 mb-5">
              {tier.title}
            </h3>
            <div className="flex flex-wrap items-start justify-center gap-6 md:gap-8">
              {tier.sponsors.map((sponsor) => (
                <a
                  key={sponsor.name}
                  href={sponsor.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={sponsor.name}
                  aria-label={sponsor.name}
                  className="group flex flex-col items-center gap-2.5 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <img
                    src={sponsor.avatar}
                    alt={sponsor.name}
                    className={`${tier.avatarClass} ${
                      sponsor.isOrg ? "rounded-xl" : "rounded-full"
                    } object-cover border border-zinc-700/60 group-hover:border-zinc-400/80 transition-colors duration-200`}
                  />
                  {tier.showName && (
                    <span className="text-sm text-zinc-300 group-hover:text-white transition-colors duration-200">
                      {sponsor.name}
                    </span>
                  )}
                </a>
              ))}
            </div>
          </div>
        ))}

        <div className="pt-4 text-center">
          <a
            href="https://github.com/sponsors/loro-dev"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-zinc-200 bg-zinc-800/70 hover:bg-zinc-700/80 border border-zinc-700/60 hover:border-zinc-500/70 rounded-lg transition-colors duration-200"
          >
            Become a Sponsor
          </a>
        </div>
      </div>
    </section>
  );
}
