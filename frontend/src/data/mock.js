export const mockBundle = {
  meta: { actor: 'APT29', created: '2026-02-01', version: '2.0' },
  items: [
    {
      technique_id: 'T1059',
      technique_name: 'Command and Scripting Interpreter',
      tactics: ['execution', 'defense-evasion'],
      hunting_hypotheses: [
        'Detección de uso de interpretes para ejecución directa',
        'Desvío de controles mediante scripts ofuscados'
      ],
      sigma_rule_path: 'sigma/apt29_t1059.yml'
    },
    {
      technique_id: 'T1078',
      technique_name: 'Valid Accounts',
      tactics: ['defense-evasion', 'persistence', 'privilege-escalation'],
      hunting_hypotheses: [
        'Uso de credenciales válidas con anomalías de horario',
        'Acceso desde ubicaciones inusuales'
      ],
      sigma_rule_path: 'sigma/apt29_t1078.yml'
    },
    {
      technique_id: 'T1003',
      technique_name: 'OS Credential Dumping',
      tactics: ['credential-access'],
      hunting_hypotheses: [
        'Acceso a LSASS y dumps de memoria',
        'Uso de herramientas de volcado conocidas'
      ],
      sigma_rule_path: 'sigma/apt29_t1003.yml'
    },
    {
      technique_id: 'T1047',
      technique_name: 'Windows Management Instrumentation',
      tactics: ['execution', 'discovery'],
      hunting_hypotheses: [
        'Uso de WMI para ejecución remota',
        'Enumeración del sistema mediante WMI'
      ],
      sigma_rule_path: 'sigma/apt29_t1047.yml'
    },
    {
      technique_id: 'T1055',
      technique_name: 'Process Injection',
      tactics: ['defense-evasion', 'privilege-escalation'],
      hunting_hypotheses: [
        'Inyección en procesos privilegiados',
        'Uso de técnicas de hollowing'
      ],
      sigma_rule_path: 'sigma/apt29_t1055.yml'
    }
  ]
}

function computeTacticCounts(items) {
  const counts = {}
  for (const i of items || []) {
    const ts = new Set(Array.isArray(i.tactics) ? i.tactics : [])
    for (const t of ts) {
      counts[t] = (counts[t] || 0) + 1
    }
  }
  return counts
}

export const mockHeatmap = {
  actor: 'APT29',
  created: '2026-02-01',
  __debug_source: 'src/data/mock.js v3',
  tactics: computeTacticCounts(mockBundle.items),
  techniques: (mockBundle.items || []).map(i => ({
    technique_id: i.technique_id,
    name: i.technique_name,
    tactics: i.tactics
  }))
}
