window.DATOS = {
 "generado": "2026-12-01 00:27 UTC",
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
     "p50_clp": 4257224,
     "p90_clp": 4496038,
     "p10_pct": 0.0084,
     "p50_pct": 0.0643,
     "p90_pct": 0.124,
     "prob_perdida": 0.0692
    },
    "36": {
     "p10_clp": 4413888,
     "p50_clp": 4835141,
     "p90_clp": 5290499,
     "p10_pct": 0.1035,
     "p50_pct": 0.2088,
     "p90_pct": 0.3226,
     "prob_perdida": 0.0062
    },
    "60": {
     "p10_clp": 4879668,
     "p50_clp": 5478373,
     "p90_clp": 6156635,
     "p10_pct": 0.2199,
     "p50_pct": 0.3696,
     "p90_pct": 0.5392,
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
     "p50_clp": 4498863,
     "p90_clp": 4985718,
     "p10_pct": 0.0096,
     "p50_pct": 0.1247,
     "p90_pct": 0.2464,
     "prob_perdida": 0.08
    },
    "36": {
     "p10_clp": 4729726,
     "p50_clp": 5659461,
     "p90_clp": 6741677,
     "p10_pct": 0.1824,
     "p50_pct": 0.4149,
     "p90_pct": 0.6854,
     "prob_perdida": 0.0074
    },
    "60": {
     "p10_clp": 5633069,
     "p50_clp": 7133176,
     "p90_clp": 8923373,
     "p10_pct": 0.4083,
     "p50_pct": 0.7833,
     "p90_pct": 1.2308,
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
     "p10_clp": 4140380,
     "p50_clp": 4894905,
     "p90_clp": 5787613,
     "p10_pct": 0.0351,
     "p50_pct": 0.2237,
     "p90_pct": 0.4469,
     "prob_perdida": 0.0598
    },
    "36": {
     "p10_clp": 5507356,
     "p50_clp": 7344042,
     "p90_clp": 9783080,
     "p10_pct": 0.3768,
     "p50_pct": 0.836,
     "p90_pct": 1.4458,
     "prob_perdida": 0.0022
    },
    "60": {
     "p10_clp": 7637391,
     "p50_clp": 11011313,
     "p90_clp": 15916423,
     "p10_pct": 0.9093,
     "p50_pct": 1.7528,
     "p90_pct": 2.9791,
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
      "costo_clp": 296203
     },
     {
      "mezcla": "Moderada",
      "costo_clp": 1289083
     },
     {
      "mezcla": "Agresiva",
      "costo_clp": 3615883
     }
    ]
   },
   {
    "meses": 6,
    "colchon_clp": 4000000,
    "por_mezcla": [
     {
      "mezcla": "Conservadora",
      "costo_clp": 493672
     },
     {
      "mezcla": "Moderada",
      "costo_clp": 2148472
     },
     {
      "mezcla": "Agresiva",
      "costo_clp": 6026472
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
    "p10_12m_clp": 4140380,
    "p10_12m_pct": 0.0351
   }
  ]
 },
 "paper_trading": null
};
