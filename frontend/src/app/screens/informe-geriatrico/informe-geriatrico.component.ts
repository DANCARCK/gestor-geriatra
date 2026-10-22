import { Component } from '@angular/core';

type TestKey = 'katz' | 'lawton' | 'sppb' | 'minicog' | 'mmse';

interface HistoricoItem { fecha: string; score: number; }
interface TestDef { key: TestKey; label: string; max: number; }

@Component({
  selector: 'app-informe-geriatrico',
  templateUrl: './informe-geriatrico.component.html',
  styleUrls: ['./informe-geriatrico.component.css']
})
export class InformeGeriatricoComponent {

  // ------- Config escalable de pruebas -------
  tests: TestDef[] = [
    { key: 'katz',    label: 'Katz',     max: 6 },
    { key: 'lawton',  label: 'Lawton',   max: 8 },
    { key: 'sppb',    label: 'SPPB',     max: 12 },
    { key: 'minicog', label: 'Mini-Cog', max: 5 },
    { key: 'mmse',    label: 'MMSE',     max: 30 },
  ];

  maxMap: Record<TestKey, number> = this.tests.reduce((acc, t) => {
    acc[t.key] = t.max;
    return acc;
  }, {} as Record<TestKey, number>);

  // ------- Estado de tabs -------
  // Iniciamos en katz para que coincida con el diseño visual por defecto
  activeChart: TestKey = 'katz';

  // ------- Formulario principal -------
  form: any = {
    paciente: {
      nombreCompleto: 'Juan Pérez García',
      nacimiento: '1950-04-20',
      edad: 75,
      direccion: 'Av. Principal 123',
      estadoCivil: 'Casado',
      escolaridad: 'Secundaria',
      codigo: 'PAC-1001',
      fechaEvaluacion: this.hoyISO(),
      profesional: 'Dra. María López',
      centro: 'Centro Geriátrico México',
      contacto: '55-1234-5678'
    },
    salud: {
      motivo: 'Revisión de control y seguimiento de funcionalidad.',
      antecedentes: 'HTA, DM2 controlada; sin eventos cardiovasculares recientes.',
      directrices: 'Cuenta con familiar responsable y documento de voluntades anticipadas.',
      enfermedades: 'HTA; DM2; artrosis de rodilla.'
    },
    signos: {
      pa: '128/78', fc: 72, fr: 16, temp: '36.7',
      peso: 68, talla: 165, imc: 24.98
    },
    puntajes: {
      katz: 6,
      lawton: 7,
      sppb: 10,
      minicog: 4,
      mmse: 27
    },
    estadoFuncional: 'alta',
    fundamento: 'Buen desempeño físico y cognitivo; autonomía para ABVD/ AIVD.',
    plan: 'Ejercicio de resistencia 3x/sem; control metabólico; vigilancia del dolor.'
  };

  // ------- Históricos (estructura indexada) -------
  historicos: Record<TestKey, HistoricoItem[]> = {
    sppb: [
      { fecha: '2024-05-24', score: 8 },
      { fecha: '2024-11-20', score: 9 },
      { fecha: '2025-05-25', score: 10 },
      { fecha: '2025-11-25', score: 10 }
    ],
    mmse: [
      { fecha: '2024-05-24', score: 25 },
      { fecha: '2024-11-20', score: 26 },
      { fecha: '2025-05-25', score: 27 },
      { fecha: '2025-11-25', score: 27 }
    ],
    minicog: [
      { fecha: '2024-05-24', score: 3 },
      { fecha: '2024-11-20', score: 4 },
      { fecha: '2025-05-25', score: 4 },
      { fecha: '2025-11-25', score: 5 }
    ],
    katz: [
      { fecha: '2024-05-24', score: 3 },
      { fecha: '2024-11-25', score: 4 },
      { fecha: '2025-05-25', score: 5 },
      { fecha: '2025-11-25', score: 6 }
    ],
    lawton: [
      { fecha: '2024-05-24', score: 5 },
      { fecha: '2024-11-20', score: 6 },
      { fecha: '2025-05-25', score: 6 },
      { fecha: '2025-11-25', score: 7 }
    ]
  };

  // ------- Interpretación agregada -------
  int = {
    sppb: '',
    katz: '',
    mmse: '',
    msg: '',
    color: '#4A2B81',
    fechaFirma: this.hoyISO()
  };

  constructor() {
    this.actualizarInterpretacion();
  }

  // ==================== LÓGICA DINÁMICA DE GRÁFICAS Y TABS ====================

  get activeTestLabel(): string {
    return this.tests.find(t => t.key === this.activeChart)?.label || '';
  }

  // Calcula 7 puntos equidistantes para el eje Y según el test seleccionado
  get yTicks(): number[] {
    const max = this.maxMap[this.activeChart];
    return [
      max,
      Math.round(max * (5 / 6)),
      Math.round(max * (4 / 6)),
      Math.round(max * (3 / 6)),
      Math.round(max * (2 / 6)),
      Math.round(max * (1 / 6)),
      0
    ];
  }

  // Retorna el historial de la pestaña actual (invertido para las tarjetas)
  datosHistorialActivo(): HistoricoItem[] {
    return [...this.historicos[this.activeChart]].reverse();
  }

  // Orden cronológico normal para la gráfica SVG (de izquierda a derecha)
  datosGraficaActiva(): HistoricoItem[] {
    return [...this.historicos[this.activeChart]]; 
  }

  // Calcula coordenadas X, Y de la línea SVG dinámicamente
  puntosGraficaDinamica(): string {
    const data = this.datosGraficaActiva();
    const max = this.maxMap[this.activeChart];
    
    if (data.length === 0) return '';
    if (data.length === 1) return `50,${260 - ((data[0].score / max) * 220)}`;

    return data.map((item, index) => {
      // 520 es el ancho útil, 220 es el alto útil del SVG
      const x = 50 + (index * (520 / (data.length - 1)));
      const y = 260 - ((item.score / max) * 220); 
      return `${x},${y}`;
    }).join(' ');
  }

  // Genera letras automáticas (A, B, C...) para los íconos circulares de las tarjetas
  getLetter(index: number): string {
    return String.fromCharCode(65 + index);
  }

  // ==================== Acciones ====================
  cargarDesdeAPI() {
    // Placeholder para integrar con tu microservicio
    this.activeChart = 'sppb';
  }

  cargarDemo() {
    // Demo: actualiza puntajes y añade un registro reciente al test activo
    this.form.puntajes = { katz: 6, lawton: 7, sppb: 11, minicog: 5, mmse: 28 };
    const fecha = this.hoyISO();
    
    (this.historicos[this.activeChart] as HistoricoItem[]).push({ 
      fecha: fecha, 
      score: this.form.puntajes[this.activeChart] 
    });
    
    this.actualizarInterpretacion();
  }

  imprimir() { window.print(); }

  // ==================== Helpers UI / KPIs ====================
  hoyISO(): string {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  // % del score respecto al máximo de la prueba (para barras si las usas)
  scorePct(test: TestKey, score: number): number {
    const max = this.maxMap[test] || 1;
    const pct = (score / max) * 100;
    return Math.max(0, Math.min(100, pct));
  }

  // Etiquetas/badges por prueba
  badge(test: TestKey): { label: string; bg: string; fg: string } {
    const s = this.form.puntajes[test] ?? 0;
    switch (test) {
      case 'sppb': {
        if (s >= 10) return { label: 'Desempeño alto', bg: '#e6f7ec', fg: '#16794f' };
        if (s >= 7)  return { label: 'Intermedio',      bg: '#fff7e6', fg: '#8a6100' };
        return        { label: 'Bajo',            bg: '#ffebeb', fg: '#a8071a' };
      }
      case 'katz': {
        if (s >= 5)  return { label: 'Independiente', bg: '#e6f7ec', fg: '#16794f' };
        if (s >= 3)  return { label: 'Dependencia moderada', bg: '#fff7e6', fg: '#8a6100' };
        return        { label: 'Dependencia alta', bg: '#ffebeb', fg: '#a8071a' };
      }
      case 'lawton': {
        if (s >= 7)  return { label: 'AIVD independiente', bg: '#e6f7ec', fg: '#16794f' };
        if (s >= 4)  return { label: 'AIVD intermedio',    bg: '#fff7e6', fg: '#8a6100' };
        return        { label: 'AIVD dependiente',         bg: '#ffebeb', fg: '#a8071a' };
      }
      case 'minicog': {
        if (s >= 4)  return { label: 'Normal', bg: '#e6f7ec', fg: '#16794f' };
        if (s === 3) return { label: 'Límite', bg: '#fff7e6', fg: '#8a6100' };
        return        { label: 'Sospecha', bg: '#ffebeb', fg: '#a8071a' };
      }
      case 'mmse': {
        if (s >= 24) return { label: 'Normal/leve', bg: '#e6f7ec', fg: '#16794f' };
        if (s >= 18) return { label: 'Compromiso moderado', bg: '#fff7e6', fg: '#8a6100' };
        return        { label: 'Compromiso severo', bg: '#ffebeb', fg: '#a8071a' };
      }
    }
  }

  // IMC helpers
  imcColor(): string {
    const imc = parseFloat(this.form.signos.imc);
    if (isNaN(imc)) return '#6e57a6';
    if (imc < 18.5) return '#a8071a';
    if (imc < 25)   return '#16794f';
    if (imc < 30)   return '#8a6100';
    return '#a8071a';
  }

  imcRango(): string {
    const imc = parseFloat(this.form.signos.imc);
    if (isNaN(imc)) return '—';
    if (imc < 18.5) return 'Bajo peso';
    if (imc < 25)   return 'Normopeso';
    if (imc < 30)   return 'Sobrepeso';
    return 'Obesidad';
  }

  // Interpretación global (simple y clara, escalable)
  actualizarInterpretacion(): void {
    const sSPPB = this.form.puntajes.sppb ?? 0;
    const sKatz = this.form.puntajes.katz ?? 0;
    const sMMSE = this.form.puntajes.mmse ?? 0;

    // Textos
    this.int.sppb = sSPPB >= 10 ? 'Alto' : (sSPPB >= 7 ? 'Intermedio' : 'Bajo');
    this.int.katz = sKatz >= 5 ? 'Independiente' : (sKatz >= 3 ? 'Dep. moderada' : 'Dep. alta');
    this.int.mmse = sMMSE >= 24 ? 'Normal/leve' : (sMMSE >= 18 ? 'Moderado' : 'Severo');

    // Mensaje global
    const flags = [
      sSPPB >= 10,
      sKatz  >= 5,
      sMMSE  >= 24
    ].filter(Boolean).length;

    if (flags === 3) {
      this.int.msg = 'Perfil funcional globalmente conservado. Mantener plan actual y refuerzo de actividad física.';
      this.int.color = '#16794f';
    } else if (flags === 2) {
      this.int.msg = 'Desempeño mixto: reforzar áreas específicas y revaluar en 8–12 semanas.';
      this.int.color = '#8a6100';
    } else {
      this.int.msg = 'Riesgo funcional. Indicar intervención intensiva y seguimiento cercano.';
      this.int.color = '#a8071a';
    }

    this.int.fechaFirma = this.hoyISO();
  }
}