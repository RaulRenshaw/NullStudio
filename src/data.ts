import { Product } from "./types";

export const PRODUCTS: Product[] = [
  {
    id: "phantom-x1",
    name: "X-1 Phantom Ultra Pro",
    category: "Phones",
    price: 1199.00,
    tag: "NEXT-GEN RELEASE",
    description: "Engineered with the new Titan-X Chip and a 200MP computational lens. This isn't just a smartphone; it's a professional workstation in your pocket.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBOrlU2lPZ_LsyVHgBI5WRvAVqp-ERwGJP1mw6JiiONVuRp7xPRxFXmhCaBJDbaN9WvmcxNn1-6ooVRzOlNj1p_IPLOAqTH_QKfeOLn0NDr7-EnbxCl5wDPOLRE9bUoJzZ4UtOBkZeZqyNfOdcVk7abFqwpvz9lKuOMLag5I4Tb-Jz6iRpnU_TxWDfsAJrTJCMINUSyJvotrV1bjqimb2dKKHlyihDFmg0vlqj0iVbbzinkGfEVGzhNcLljMiH8yUi6y0n8BanovAE",
    rating: 4.9,
    specs: {
      CPU: "Titan-X Chip",
      Camera: "200MP Computational Lens",
      OS: "Android 14 (ElectroOS Pro Skin)",
      Display: "6.8\" LTPO OLED, 144Hz"
    }
  },
  {
    id: "studio-headphones-g2",
    name: "Studio Pro Headphones Gen 2",
    category: "Audio",
    price: 129.00,
    originalPrice: 199.00,
    discount: "-35%",
    tag: "Flash Deal",
    rating: 4.9,
    description: "High-fidelity black studio headphones showcased in dramatic professional Commercial space. Experience pure audio engineering with active custom isolation.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuA3FvVytrzRn3GB1KhP9VUbNB8Vzh5CgN-goHl6g_1SS4o992Ppc1koTYMsYe2RI49hrCCFJK8ISTve1GruqeLE5Dwil3jOmKye013C7-pKw33FhVUZj2NxDIIlldglRficLxWwaMHDYr18eofSpq21Ei3VKi4CsO5AJsMV3iV46Jwv9d9p4MAhIWeDMZOPtbsHLO10L_2M49NfqizFu3PNhESs8H_whBMBmcO0C-V-tsHsnbE5LoXSOalFVHcclTW537m35NKViCE",
    specs: {
      Weight: "280g",
      Battery: "50h Duration",
      Connectivity: "Ultra-low Latency BT 5.4"
    }
  },
  {
    id: "titan-active-smartwatch",
    name: "Titan Active Smartwatch",
    category: "Phones",
    price: 239.00,
    originalPrice: 299.00,
    discount: "-20%",
    tag: "Flash Deal",
    rating: 4.6,
    description: "A modern, minimalist smartwatch with a circular OLED face displaying real-time analytics. Premium brushed steel finish and durable strap.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAgVMP3dzVXw7y8-AyMOnvBd9RdjDihoVGNTZNkU0DX2Rn0z1mlk7OU_2QATKwTDvzgoe9DtTtJMK4PKR31GnYEB6-p7aFhDTYDDGfN58-oBCPur2a7X0x5412547bnG4PINnoqJvPUElH5rcqO8uLlg72S6RqahFPUL-lE39s9reCEWoe92h_1G_g_FEyDnHPKP8mtXDPh0qQVd6PiFklzWDUCjVfDxrPK_U8E1aQeTDJNqZoPUVuK87KXofyDRonpvd2_4iOPuYI",
    specs: {
      OS: "TitanOS v4",
      Display: "1.43\" AMOLED Gorilla Glass v5",
      Battery: "14 Days Standby"
    }
  },
  {
    id: "logitech-click-ultra",
    name: "Logi-Tech Click Ultra",
    category: "Gaming",
    price: 85.00,
    originalPrice: 105.00,
    discount: "-15%",
    tag: "Flash Deal",
    rating: 4.7,
    description: "An ultra-slim, dark grey mechanical keyboard with customizable RGB backlighting under premium PBT keycaps. Crafted out of aerospace grade aluminum.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAsO2PumDeYBcLqw35On-VCnPVdoU-f7VPcReKquCtzR3t8l87pAlxWB0EH1BKF-CAa-liA6zVIOHoMydEa2uXGH6Etb0p4Cba_2JiE6tSXmV0qGtFqraJaib4wvMsJITkuMyLCwK1lGabsakOLApjJ_q_U8dsHLzgKkuSc4Ll-FUkbAg_IboJRbrzL7qVH219VhJBQbZ7i38W7x4eh7dykdEgp5Dsqy-u77kVAK1kEfOSTRtj-0uAfyebB23VsQN7b-F1twIYlReo",
    specs: {
      Connectivity: "USB-C, Bluetooth and 2.4Ghz",
      Weight: "720g"
    }
  },
  {
    id: "sonic-buds-elite",
    name: "Sonic Buds Elite",
    category: "Audio",
    price: 59.00,
    originalPrice: 99.00,
    discount: "-40%",
    tag: "Flash Deal",
    rating: 4.5,
    description: "High-performance wireless earbuds in a sleek, compact charging case. Includes ANC and true ambient passthrough.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDxcvqF7fS5OsNHJiiVDSsWlN0d8oYxWKpulfaaH859Uk3voTWTC6aWG0k9GZVbhjMB5wOg2rPZedWjxuWw5FS8vzl1He2Baa_RODGb-bhcwkusoK8hnjiTxma12nWkPWisvLsYiaTyJgFsZk2n0yg8xe4WgXXPfmKO5NkOrRmSxfn5xEV_zNLnMepqZGWRt7VNtdJfAHZMCySsPHBycKiiTWT3qq_b6BG8ZAOPrGZHwB7Bg22J1rGEMFpd3-22nfikmzavadbM34U",
    specs: {
      Battery: "8h Earbuds + 32h Charging Case",
      Weight: "4.8g per earbud"
    }
  },
  {
    id: "vertex-x-series",
    name: "Vertex X-Series Workstation",
    category: "Computers",
    price: 3499.00,
    rating: 5.0,
    description: "The world's most powerful consumer desktop. Loaded with the 14th Gen Intel Core i9, liquid cooling, and professional graphic architecture for extreme workflows.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAZFlzuJNQ63O0VbOlXa7AV9orpRRwZtEBePMzZvXM_JyYTFf7CbpWnsCeJ0PgAXj5vu9fM4Qixkg2Gd9lk4lVpv3LNGE_dIAI_8q1cEKvdK25nMUe9cYO5TqjXphEKQJUYde19EDhjR4xdU4e3r-hZO8P-Jjrb4q0FneBfPCz4bCZTRj0AaDC20I6GKKpNhABg1HndB0ECJ11fl7RcndLvXPZGoA_QN6siBmN4qrUB2cYdZFwk0nW3NN2C8c8NWNT_czzlnbLZKFU",
    specs: {
      CPU: "Intel Core i9-14900K",
      GPU: "NVIDIA GeForce RTX 4090 24GB",
      RAM: "128GB DDR5 6000Mhz",
      Storage: "4TB NVMe SSD PCIe Gen5"
    }
  },
  {
    id: "pro-glide-9000",
    name: "Pro-Glide 9000 Mouse",
    category: "Gaming",
    price: 89.00,
    rating: 4.8,
    description: "A close-up of a professional high-precision optical gaming mouse with custom side buttons and a reliable braided cable.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuC7IBy2nLNz-Z0CSDN_2ngo2hZRRozzBcBmO_GLA-VA4TnVkFhOX4ikaXNxOZwVdzH7kWviFDYU1Lxf5RgyA4MfkOSbZ8KcdwIwH6VJ2p8LJ-z-zPkQR3TOB5qeZDcIZzOCC7elF8uCl4c8LLKS4WKsVEQidUPlzTGCQsDbCD-uCoU4vx4Ur54mmcQaXYeK3l_A_wa9RccjO9TCQTMsjohzSrA9mlyHGSh4YJtwSoNNdvUHh5uP4v_u5F8MXZybRBrPwmhEug84S_w",
    specs: {
      Weight: "63g",
      Battery: "90h wireless play"
    }
  },
  {
    id: "air-lite-13-ultra",
    name: "Air-Lite 13 Ultra",
    category: "Computers",
    price: 1299.00,
    rating: 4.7,
    description: "An ultraportable laptop with an elegant brushed-aluminum chassis, vibrant Retina display, and an extremely thin outline.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuD_gXBXyKVmKXUJwozRhMTTr24J9E_ivUf-r-x3_wWiwQhC39ZhKovhao1J5gKGx9NSx0nySMBqAAoxOIW2u1PbDs_7xF9eOU8GUdTcjydq_djdCy6CfgFKKdisuBmDp_B-aeuL9CljdzWS3N6YR5UFEbcMTVAEzPoCo0DlLOhR8IlkLJPGhuR7F4hn2uKNG_y6EixEhsBiPPD17KnasF1Sn0Swt40_R30-r8qccjvmbBuOPAmhT8j9gfi1R8MO29pRJYjR1-hEkwQ",
    specs: {
      CPU: "Apple M3 or Intel Core Ultra 7",
      RAM: "16GB Unified",
      Storage: "512GB NVMe SSD",
      Weight: "1.13 kg"
    }
  },
  {
    id: "master-monitor-5",
    name: "Master-Monitor 5 Speaker",
    category: "Audio",
    price: 450.00,
    rating: 4.9,
    description: "Professional grade active reference monitors with hand-woven carbon fiber cones expressing elite sound engineering.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAdBWUQlQtZp8S9v5dAE7lIiGenNqv85sp9KHI5ZtzQ0pTnyLM0FWWROatx4V85s0PgP4ht2nMkoYIxEKBgzd-OXxs3VpIQhAdpAK2u50eheUaIkM5RLnW2iVB6BmWeTco0k3VVgUBb_SLPFtmXCGmxV08DrrYy9mdlYwKSY9NOTrmgk71XJEAg9pdEYLg2cpFtLdre3hQDBzWuZouowVUYvNh_ot4oPu9Ew8bN7nFCjyHP3iH5btHXAtkVNavqadKNKzaLc9CWfPg",
    specs: {
      Connectivity: "Optical, TRS, Bluetooth, RCA",
      Weight: "4.5 kg per monitor"
    }
  },
  {
    id: "aero-x-studio-pro",
    name: "Aero-X Studio Pro",
    category: "Audio",
    price: 349.00,
    rating: 4.9,
    subtitle: "AUDIO SYSTEMS",
    tag: "Premium",
    description: "Active noise canceling with dual-core neural processing and graphene acoustic drivers for pure pristine sonic accuracy.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDn_71bSTOehDNZ29T8npltYBuLmGOematMtGPqMvKvxVL1PQ0Hvs44PaRsf6txFV_jOLOxb8J_HEQ8u4KPKHPUbpeepW-vSBf9MA9PleMOX_sSldXLyOH3oO2DdLpQ2GHWiKVCjGcYx56AXty2_gf8jgEinchUoEXj34EaJj1Uy_Vw73DWSbM91VUFhp4fLIemKGqZiXepbGLfGp3qTMRjYZw7ISP3ATF8pjus8gSGXSMaghLDsfOS0VWPj8DHD_xFLwGjkYYNKcU",
    specs: {
      Weight: "290g",
      Battery: "45h playback"
    }
  },
  {
    id: "titan-curve-38-uhd",
    name: "Titan Curve 38\" UHD",
    category: "Computers",
    price: 1299.00,
    rating: 5.0,
    subtitle: "DISPLAYS",
    tag: "New",
    description: "Nano-IPS curved ultra-wide panel with 144Hz refresh rate, HDR 600, and 99% DCI-P3 color precision.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDOqZQtsWPe6riZwtcUot5rhhHziF0e2mjieRIJNmrHG7VxA60embSQZfohFFMLhxmqpoYMYQyJ98g5QJ1AUojFNOWiTCdaeP_cRDCD-nhnWI2e9ZU0_XM7vfe9-TdmgEfjfvigo008jBamImpSCwyqIrxCQpJwnCJ9LISNg-2w-2sVufTCXQAQ0fHBJwxOf9_mRoCkAeafyANjoynPQOAkI0MkaG8xLW_c_6p9AhQg2pvTdvSQItREIzDxlOkGQkKRf-TfdZC7UkM",
    specs: {
      Display: "38\" UltraWide Curved Nano IPS (3840x1600)"
    }
  },
  {
    id: "neural-core-click-z",
    name: "Neural Core Click-Z",
    category: "Gaming",
    price: 189.00,
    rating: 4.8,
    subtitle: "INPUT DEVICES",
    description: "Tactile optical switches with custom tuning and zero-latency wireless connectivity. Built with a solid milled anodized aluminum frame.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDBSH4NHvODb5Op-pABOYV_lK3zHrtdFNzbCtAVLbUQPjmw9UVj4YQgAaDMB8Vc6BxYGnWy7dnpoA8Ic-UP1IDvueQtjwT6fmDvlOd3fZKQNcXB2rqwCYZDGroRkIT-rtnpxR1e-9YlIQJnA5YyOUHQidbvLu27zHm41iiln2bf804ApMcIjpN2RGFkRdr5pSpaBHxNs5EZpxcjkuukbq13tGIjEVFyWKidQg2K_XqUdvWKEvWBwtBaOdIsDVOqLNbgWPAuAHZpPaQ",
    specs: {
      Weight: "840g"
    }
  },
  {
    id: "aero-tab-s12-ultra",
    name: "Aero Tab S12 Ultra",
    category: "Computers",
    price: 1099.00,
    rating: 4.7,
    subtitle: "COMPUTING",
    tag: "Backordered",
    description: "The world's thinnest workstation tablet, powered by the architectural M3 custom chip and dual Thunderbolt channels.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAP6B1ADgnOiTKouGzFEMa7lbOv6jQbbArnTQTRFD8CPFUd1EAHgEz9s_XWqClR8Qz9YuCjeKZ6B9xHFgtjI_L9A6Jlt4Xyq3lfBxrkT3EgayIgqWCLTTJMOMUx3-XAs7gDCzwF75akFJ2EfkSg6aeCjyYs85w8hv7egn3ZFcvT-KlqM_MIf_yN_wfxA-kjidh2uXT7VGqRZoYBQVdW1_6SOaBCEpqw5l2QsTSXnhOnt6PkAyuOfNdhAPkVLtv-xWelTLltxZrPzuA",
    specs: {
      CPU: "Aero M3 Octa-Core",
      Storage: "512GB PCIe Gen 5",
      Display: "12.4\" ProMotion Tandem OLED"
    }
  },
  {
    id: "titan-glide-8k",
    name: "Titan Glide 8K",
    category: "Gaming",
    price: 129.00,
    rating: 4.9,
    subtitle: "INPUT DEVICES",
    description: "8000Hz native report polling rate for extreme pixel-perfect target acquisition and immediate latency response.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCaiflBx6LIVagXFPJAH9fmWNfmJdFiVb5hOb_mE2nVmU7mQRcoL25uoTK7SeZyE1X4ClxHZ2yJtIX6U9NmUqO0cNcLwtd4d4h99REtDSMcXXS5vQJT9KTPn5FzbeyLabpgNMLuBY1wyY9irZnkeI2FHBjJP_hjic5QMkvDztJ-suzWYa8zIDhIts-24tbcMwkl4fwvYA8ZqcDCc4-5k4aJ1wEifKfj4fBU6kXpSTiPVEjwek3WfvE6VZh2WVvgRPcdnmTbzcX39HM",
    specs: {
      Weight: "54g"
    }
  },
  {
    id: "quantum-reactor-x1",
    name: "Quantum Reactor X1",
    category: "Computers",
    price: 3499.00,
    rating: 5.0,
    subtitle: "SYSTEMS",
    tag: "Flash Sale",
    description: "Custom pre-built workspace and gaming engine, hosting modular thermodynamic cooling and isolated cryogenic pumps.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuD2uVUWTR0MDzw8oIntc7y8M28yIi1EivjWQpaJZBBCzUO16KLnqGOvoyPBINrzlXsy-Ky1h4-X-zSOaDZBsCH1Iq4RP7j5OljMmD7CMaJ88K0LcX9giNBlqivFL5qMusBb3SYuV3DHAhyzmwS6-bgCWGigXy1Hm5AQZgfIyfANMcbXyGeb7sqVwW-8qSUgrUrb57DqGG2WrCyq1sC0dSi03PGXW_5JVD6rNrMcN8D9sLAtc6ZABAs-95NEpOsbcL3MMdKu98FFOsg",
    specs: {
      CPU: "Intel Core i9-14900KS",
      GPU: "RTX 4090 24GB Liquid Backplate",
      RAM: "64GB DDR5 7200Mhz Dual Channel"
    }
  },
  {
    id: "pro-gamer-x15",
    name: "Pro Gamer X15",
    category: "Computers",
    rating: 4.8,
    reviewsCount: 128,
    originalPrice: 2899.00,
    price: 2499.00,
    tag: "New Arrival",
    description: "Engineered for the elite. The Pro Gamer X15 combines a sleek aerospace-grade chassis with uncompromised thermal architecture to deliver ultimate performance in every frame.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAhLAUHU28I4nmQpUMSq31046JC7bRVFVd1zyUIPCGjnqfJVARLqMidYBOobbcokNV0H3gzaSraK0yukeLZLgQMN1M4SynbSG-rJoZphSpNj2IE7_pJwYtv_uHefcLFXkYzZCM7vP5Q9wkzSOzdqUvzON1KlG0YJkggD4LPsv9fglUxAZawEQTiqoJfFTefIDrQhle1ySs8QbtxKFdtoaGb7csBcbHCEJFJAPXopfWIDUQMf0s8BANAHL7NG0cM0IVh6XXD12lqebQ",
    gallery: [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAhLAUHU28I4nmQpUMSq31046JC7bRVFVd1zyUIPCGjnqfJVARLqMidYBOobbcokNV0H3gzaSraK0yukeLZLgQMN1M4SynbSG-rJoZphSpNj2IE7_pJwYtv_uHefcLFXkYzZCM7vP5Q9wkzSOzdqUvzON1KlG0YJkggD4LPsv9fglUxAZawEQTiqoJfFTefIDrQhle1ySs8QbtxKFdtoaGb7csBcbHCEJFJAPXopfWIDUQMf0s8BANAHL7NG0cM0IVh6XXD12lqebQ",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDvkqbp0ibtQ_p-23AGNVFOpqlwOvviDotjdRBV3nc-Yra69PtNkAy2A1PQ5zvexFRxhUlnZo9D3l2mIEbwjr3q9qBtAQJlIGeQV8ps6J2fcrbsJvCpw_B6N75XmFPp6yuNHvDFEVkrjamPkGPENx1T436NbWhZnRUvf14_26UYSN1d6GF7d3nUWA-L39dXW5erlDiF3YJ5f3zOEc4S4O5ASt196HUoaNrew_u9A6R9sqn4VzQSgbfxfzVz5aWtuplIRVgxUedpQ1w",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDP_XXR7xlMINjXOXUfp3-kzzGke6qOgBBYSAsN10eGcG4366d2VNVwzfhb37u_zDsh9MSBGFEkY_cwQC7Vkf004bL2W2tn5M-YSDkkprVXbpt8c92pJRROQN3x8iEeexm1uBEwblM3uB4LpsMOAvHkGWm-VOSnBDusS2Lvh1oRsLrYOOc1IG671Vs_94MMKDMFrd4rLQ4JvuPxABChx_oEePy4b9wXVb-UtjK9ca3Tlzu3zmoNrlUpf05QjgVgFalJHlPibK0leq4",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDdx8TJ7e5fV6KnZzpX76ydVBMyI80WHeiUwDatGJQMUwWEThih4B3A2dGkga5C_JELjxOFQUmSJS9v4eFjU5s2BiXC5Z8erfK8cyXRTUkQFARuELevJMXEcaklbZwx-qWk5oUS3pU8dhP8okFg-ghgjwCgAks4DClRz453ICfjyyQpy_Lk73lNjtrugttPstHK9SAsxFMxN6YB8w2zoFcdJrwavVGKQgjiZWQ7WtZOp6eL7hbxn1NY6arwGmQmltGxAp1YnpQbqTc",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuClTLHNyQoly8UnWDahZ0pN3lnpXfyrHPgAJfo6t4c-Ep36JszUSNEL1N_peIEGHOzT9aZZqgdPrG8qaPcIJtUzkQGB_P8Zbtyb_H9l_qDTCT1JfMZLu-LV5rBmqscNq-8LpPci4IahP-WGS7S0Rj4CYA1q7jlQzYfi6mJfkcbjm379arwjdTy4zNnFBso52o-5BXlQeVV8eFgN52yDqW2L8dMXzMajZmDaXlrzYhjH7VPZrfySktgGQ_fPEu3tam_agh5inIODPFw"
    ],
    specs: {
      OS: "Windows 11 Pro",
      Display: "15.6\" QHD 240Hz OLED",
      Storage: "2TB NVMe PCIe Gen5",
      Weight: "2.1 kg / 4.6 lbs",
      Battery: "99.9 Wh High-Capacity",
      CPU: "i9-14900HX",
      GPU: "RTX 4090",
      RAM: "64GB DDR5"
    }
  },
  {
    id: "pro-pulse-mouse",
    name: "Pro Pulse Mouse",
    category: "Gaming",
    price: 129.00,
    tag: "Best Seller",
    description: "A professional ultra-lightweight gaming mouse with carbon fiber weave and dual laser sensors.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBFWUEkzXEHJQSGeBO9sEkDGukLM3vYRByZ6uv8OplHofDtVpoF7MsP3RHxx9NpyXokQGtXDOiZeiQ3V7EuriLcv1adzjA1RbGzDBRdmo5Qf33ARJ4dADq8BCdnKVr22sne2j4za8SVt8k9mDf2xpDcsLkR1NwJfp8lZ4BpWZ7sWbB4ynOmXkpYuy_RcPQqlfxzGrQJD0aXx5eSML_PCSn8lA6tekTvyFa65I7yzNX3CfpWeKVIz5XNe09OaxIBsnx4O20_4IqLhGc",
    specs: {
      Weight: "58g"
    }
  },
  {
    id: "sonic-pro-h7",
    name: "Sonic Pro H7",
    category: "Audio",
    price: 299.00,
    description: "Premium gaming wireless audio gear featuring mesh ergonomics and spatial sound signature tuning.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCQV4VFEMIzvvgp0pEQu9aMcohtc8GBXoA-hzPgyFqpiqdmajhOcjlcSaKVdb5pTVDa8W6pIVgwlZFeQRFOHZITmdiqZynEP4qiD7KyIZmjEufg0ar-HUBcP7-4mOU-hlBaB3doAeEmSQIZ39N7L2iacEY2nlFwEPVBg0arHHWjjKc5P1g2QT3dUcxit_eBnzEzhZIwEWSvjgXTikzxtkSA6X1mo1DTlU1nDQU4RCbkjlyvhG0EKffzvkJ3WKrIncTPZHKDlO8F6a8",
    specs: {
      Battery: "40h",
      Weight: "310g"
    }
  },
  {
    id: "core-tkl-keyboard",
    name: "Core TKL Keyboard",
    category: "Gaming",
    price: 189.00,
    description: "Tenkeyless ultra-compact mechanical keyboard featuring custom linear switches and crystal style keycaps.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDg4PzmMpRJMeJNiXc52i6cNv9fZq11viHzr22BRhez9hGm5yIUHdysPm-A37VJwPqFq3y52ngqqg-pQ6Wo7yRNfNnRPAEN_YpN7rMDMsG7zwf4wIGOlbDfRkahUfbmovhf59PhlRCiXl0Ol4FNji2EV0uTHDfzZjZONGaawNvc1HBhDskZVtOnALRX1n87zzVKL2aIhGFwzNUsZ2bvuLtgiQgn7xDlXuJZvzljc886HpiCspgbIi3azp1dX4SAJTs9dJmJTk8a5Bk",
    specs: {
      Weight: "710g"
    }
  },
  {
    id: "apex-gaming-throne",
    name: "Apex Gaming Throne",
    category: "Gaming",
    price: 449.00,
    description: "Ergonomic gaming seat crafted out of carbon fiber styling and support nodes.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBu6FTokvXo88rKtTHgICfDLLysaurk5dPzB2V7LtesEEkjjtVaeGlNiCUuglH_BQkCxyKk5-Oj_J-_j0xKzVi6beQgjmCE-wYFCTNnMxc4lOgQ6nDRpvmnb0RlpZvvfv98nbK24PhmGKxDv-vLMRIvQlsfH1XHH-XajRIMjPfk1-gDhsYP_dh16RzWXVNKTd_y4ldW2Sw3Bj7oFZvYBOONQgHpNDGg8Xvp-dNHqt9QJ6lcu4ugnQQPMa8ikEgYHwFGUQKqvNsF9EQ",
    specs: {
      Weight: "22 kg"
    }
  },
  {
    id: "apex-predator-x17",
    name: "Apex Predator X17 Gaming Laptop",
    category: "Computers",
    price: 3499.00,
    tag: "PERFORMANCE_TIER_01",
    subtitle: "RTX 4090 • 64GB DDR5 • 2TB NVMe Gen5",
    description: "A high-end flagship gaming laptop with a brushed aluminum chassis and glowing RGB mechanical keyboard.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAx1g8ELuEepkBJXNH4E_YsfE7U432A2MMe83x_R4LTFMzJ5fojsKCaE5FocZUWYKVJZnAhFYf3zUBvEPPpmfUwPnEwU8BAcjFZb0abpgYJ7RsyIk9OYhMQKLioPKqC0qw6xRurzRP7v3KtqZvAjn2vjzvNlqkkYCHY6V0YFF2Qep5oCKUhN6LqAjuyDI0qu6FKgikLNYig_gcHGbZx5reW44CKAg2JrZZSnqE3b5rbEB_4ElANEtfFuC2HfAhks03aLp7Dxyj9x7Q",
    rating: 4.9,
    specs: {
      CPU: "i9-14900HX",
      GPU: "RTX 4090",
      RAM: "64GB DDR5",
      Storage: "2TB NVMe Gen5 SSD"
    }
  },
  {
    id: "zenith-zero-anc",
    name: "Zenith Zero ANC Headphones",
    category: "Audio",
    price: 449.00,
    tag: "AUDIO_PRECISION",
    subtitle: "Active Noise Cancellation • 40h Battery • Spatial Audio",
    description: "A pair of professional noise-cancelling headphones featuring matte black finish and leather ear cushions.",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAH-XcQUm5Z1twpabdHMXJzIl4q5ED1FXZxBeJPnwzW2Mi6uiebJ0vrcD8ooqzCRpGfGWgEw7Ld_aEOaNly8sp3wNHA7SJMtoDTMbqRoivKg0vMvbgEnCA-QR-Far0M8-ppmf-vjewiMcX_VUlXESEn57DdVLIeEJ5R6_MzlkCjpumD4mGeKkY5ls2whdwqThAHpZvc41fdZFXOmCvXtUX67E1_KxtKrUkTPP_nkD2F4n8QwW6xHSp1X2D7dHAPH5qmnKCv7Uh_CU0",
    rating: 4.8,
    specs: {
      Weight: "295g",
      Battery: "40h",
      Connectivity: "Wireless High-Res Audio"
    }
  }
];

export const CATEGORIES = ["Computadores", "Celulares", "Áudio", "Gaming"] as const;

export const PROMO_CODES: Record<string, number> = {
  "ELECTRO": 100, // $100 off
  "PRO10": 10,    // 10% off
  "WELCOME2026": 200 // $200 off
};
