window.DATOS = {
 "generado": "2026-12-08 00:51 UTC",
 "parametros": {
  "monto_clp": 4000000,
  "perdida_max_aceptable": -0.15,
  "tasa_deposito_anual": 0.045,
  "n_simulaciones": 5000,
  "bloque_meses": 6,
  "activos": {
   "deposito": {
    "nombre": "Depósito a plazo CLP",
    "nota": "Tasa fija configurable, sin volatilidad ni riesgo cambiario."
   },
   "dividendos": {
    "nombre": "Acciones de dividendos",
    "nota": "Proxy: VYM (canasta de acciones de dividendos USA)."
   },
   "fm_deuda": {
    "nombre": "Fondo mutuo deuda",
    "nota": "Proxy: AGG (bonos USA) menos 1,2% anual de comisión."
   },
   "sp500": {
    "nombre": "ETF S&P 500",
    "nota": "SPY, retorno total con dividendos."
   },
   "tech": {
    "nombre": "ETF tech/semiconductores",
    "nota": "SOXX, retorno total con dividendos."
   }
  }
 },
 "rango_datos": {
  "desde": "2011-12",
  "hasta": "2026-11",
  "meses": 180
 },
 "mezclas": [
  {
   "nombre": "Conservadora",
   "pesos": {
    "deposito": 0.6,
    "fm_deuda": 0.3,
    "sp500": 0.1
   },
   "horizontes": {
    "12": {
     "p10_clp": 4033584,
     "p50_clp": 4256764,
     "p90_clp": 4495383,
     "p10_pct": 0.0084,
     "p50_pct": 0.0642,
     "p90_pct": 0.1238,
     "prob_perdida": 0.0692
    },
    "36": {
     "p10_clp": 4413648,
     "p50_clp": 4833230,
     "p90_clp": 5288453,
     "p10_pct": 0.1034,
     "p50_pct": 0.2083,
     "p90_pct": 0.3221,
     "prob_perdida": 0.0062
    },
    "60": {
     "p10_clp": 4878355,
     "p50_clp": 5474458,
     "p90_clp": 6147452,
     "p10_pct": 0.2196,
     "p50_pct": 0.3686,
     "p90_pct": 0.5369,
     "prob_perdida": 0.0004
    }
   },
   "peor_anio": {
    "anio": 2022,
    "retorno": -0.0354
   },
   "mejor_anio": {
    "anio": 2021,
    "retorno": 0.1237
   },
   "max_drawdown": -0.0543,
   "alerta_tolerancia": false
  },
  {
   "nombre": "Moderada",
   "pesos": {
    "deposito": 0.25,
    "fm_deuda": 0.25,
    "sp500": 0.35,
    "dividendos": 0.15
   },
   "horizontes": {
    "12": {
     "p10_clp": 4038509,
     "p50_clp": 4497023,
     "p90_clp": 4985381,
     "p10_pct": 0.0096,
     "p50_pct": 0.1243,
     "p90_pct": 0.2463,
     "prob_perdida": 0.08
    },
    "36": {
     "p10_clp": 4728494,
     "p50_clp": 5654012,
     "p90_clp": 6735237,
     "p10_pct": 0.1821,
     "p50_pct": 0.4135,
     "p90_pct": 0.6838,
     "prob_perdida": 0.0074
    },
    "60": {
     "p10_clp": 5631500,
     "p50_clp": 7117106,
     "p90_clp": 8909918,
     "p10_pct": 0.4079,
     "p50_pct": 0.7793,
     "p90_pct": 1.2275,
     "prob_perdida": 0.001
    }
   },
   "peor_anio": {
    "anio": 2022,
    "retorno": -0.0906
   },
   "mejor_anio": {
    "anio": 2021,
    "retorno": 0.3034
   },
   "max_drawdown": -0.11,
   "alerta_tolerancia": false
  },
  {
   "nombre": "Agresiva",
   "pesos": {
    "deposito": 0.1,
    "sp500": 0.45,
    "tech": 0.3,
    "dividendos": 0.15
   },
   "horizontes": {
    "12": {
     "p10_clp": 4138678,
     "p50_clp": 4894697,
     "p90_clp": 5787612,
     "p10_pct": 0.0347,
     "p50_pct": 0.2237,
     "p90_pct": 0.4469,
     "prob_perdida": 0.06
    },
    "36": {
     "p10_clp": 5506618,
     "p50_clp": 7340299,
     "p90_clp": 9780770,
     "p10_pct": 0.3767,
     "p50_pct": 0.8351,
     "p90_pct": 1.4452,
     "prob_perdida": 0.0024
    },
    "60": {
     "p10_clp": 7634048,
     "p50_clp": 11001416,
     "p90_clp": 15914737,
     "p10_pct": 0.9085,
     "p50_pct": 1.7504,
     "p90_pct": 2.9787,
     "prob_perdida": 0.0004
    }
   },
   "peor_anio": {
    "anio": 2022,
    "retorno": -0.1897
   },
   "mejor_anio": {
    "anio": 2021,
    "retorno": 0.5348
   },
   "max_drawdown": -0.1897,
   "alerta_tolerancia": true
  }
 ],
 "emergencia": {
  "fondo_actual_clp": 0,
  "meses_cubiertos": 0.0,
  "gasto_mensual_clp": 800000,
  "horizonte_costo_meses": 60,
  "escenarios": [
   {
    "meses": 3,
    "colchon_clp": 2400000,
    "por_mezcla": [
     {
      "mezcla": "Conservadora",
      "costo_clp": 293803
     },
     {
      "mezcla": "Moderada",
      "costo_clp": 1279483
     },
     {
      "mezcla": "Agresiva",
      "costo_clp": 3610123
     }
    ]
   },
   {
    "meses": 6,
    "colchon_clp": 4000000,
    "por_mezcla": [
     {
      "mezcla": "Conservadora",
      "costo_clp": 489672
     },
     {
      "mezcla": "Moderada",
      "costo_clp": 2132472
     },
     {
      "mezcla": "Agresiva",
      "costo_clp": 6016872
     }
    ]
   }
  ],
  "riesgo_liquidacion_12m": [
   {
    "mezcla": "Conservadora",
    "p10_12m_clp": 4033584,
    "p10_12m_pct": 0.0084
   },
   {
    "mezcla": "Moderada",
    "p10_12m_clp": 4038509,
    "p10_12m_pct": 0.0096
   },
   {
    "mezcla": "Agresiva",
    "p10_12m_clp": 4138678,
    "p10_12m_pct": 0.0347
   }
  ]
 },
 "paper_trading": null
};
