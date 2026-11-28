import React from 'react';

interface SpecRow {
  subsystem: string;
  material: string;
  transduction: string;
  benchmark: string;
}

const PATCH_SUBSYSTEMS: SpecRow[] = [
  {
    subsystem: 'Dry Biopotential Electrode',
    material: 'SWCNT / PDMS Elastomer Mesh',
    transduction: 'Conformal capacitive-resistive skin interface (no Ag/AgCl hydrogel)',
    benchmark: 'Z < 20 kΩ @ 10 Hz · SNR 35.4 dB',
  },
  {
    subsystem: 'Sweat Glucose Channel',
    material: 'GOx-Functionalized SWCNT Network',
    transduction: 'Amperometric H₂O₂ oxidation catalyzed by glucose oxidase',
    benchmark: '0.05 – 0.35 mM linear range · pH 6.4',
  },
  {
    subsystem: 'Electrolyte Hydration Channel',
    material: 'Na⁺ Ion-Selective PVC/CNT Membrane',
    transduction: 'Potentiometric Nernstian response (~59 mV/decade)',
    benchmark: '20 – 110 mM Na⁺ · 1 s sampling',
  },
  {
    subsystem: 'On-Patch Energy Storage',
    material: 'Twisted CNT Fiber Supercapacitor',
    transduction: 'Electrostatic EDLC charge storage with BLE 5.3 SoC PMIC',
    benchmark: '94% SoC · 12 ms inference latency',
  },
];

export const PatchSpecsSection: React.FC = () => {
  return (
    <section
      id="patch-specs"
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            SWCNT-PDMS Biosensor Patch Architecture
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Nanomaterial transduction layers &amp; hardware calibration parameters
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500">
          BLE 5.3 GATT Stream · 250 Hz ECG / 1 Hz Sweat
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 font-mono uppercase tracking-wider text-[11px]">
              <th className="py-2.5 pr-4 font-semibold">Subsystem</th>
              <th className="py-2.5 pr-4 font-semibold">Nanomaterial Stack</th>
              <th className="py-2.5 pr-4 font-semibold">Sensing Mechanism</th>
              <th className="py-2.5 font-semibold text-right">Operating Envelope</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {PATCH_SUBSYSTEMS.map((row) => (
              <tr key={row.subsystem} className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                  {row.subsystem}
                </td>
                <td className="py-3 pr-4 text-slate-700 font-medium whitespace-nowrap">
                  {row.material}
                </td>
                <td className="py-3 pr-4 text-slate-600">{row.transduction}</td>
                <td className="py-3 font-mono tabular-nums text-slate-800 text-right whitespace-nowrap">
                  {row.benchmark}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
