import { ExternalLink, FileText, Scale, ShieldCheck } from 'lucide-react'
import { AdminLayout } from '@/components/admin/AdminLayout'

const officialLegislationUrl = 'https://cbaplang.corpodebombeiros.sp.gov.br/internetCB/#/LegislacaoConsulta'
const decreeUrl = 'https://www.al.sp.gov.br/repositorio/legislacao/decreto/2024/decreto-69118-09.12.2024.html'

export function AdminLegislation() {
  return (
    <AdminLayout>
      <div className="max-w-4xl space-y-6">
        <div className="border border-[#c2996b]/30 bg-gradient-to-r from-[#0d1117] via-[#151e2a] to-[#0d1117] rounded-sm p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-start gap-5">
            <div className="w-11 h-11 shrink-0 flex items-center justify-center rounded-sm bg-[#c2996b]/15 text-[#dfba8f] border border-[#c2996b]/30">
              <Scale className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="text-[10px] uppercase tracking-[0.18em] font-semibold text-[#dfba8f]">Referência técnica</p>
              <h1 className="mt-1 text-2xl font-light text-white">Legislação e documentos oficiais</h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-400 max-w-2xl">
                Consulte diretamente a biblioteca oficial do Corpo de Bombeiros de São Paulo para baixar
                Instruções Técnicas, portarias, formulários e versões vigentes dos documentos.
              </p>
              <a
                href={officialLegislationUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center gap-2 px-4 py-3 rounded-sm bg-[#c2996b] text-[#070b10] text-xs font-bold uppercase tracking-wider hover:brightness-110 transition"
              >
                Abrir legislação oficial do CBPMESP <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <article className="border border-slate-800 bg-[#0d1117] p-5 rounded-sm">
            <FileText className="w-5 h-5 text-[#dfba8f] mb-3" />
            <h2 className="text-base text-white font-medium">Decreto Estadual nº 69.118/2024</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Regulamento de Segurança Contra Incêndios das edificações e áreas de risco no Estado de São Paulo.
            </p>
            <a href={decreeUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#dfba8f] hover:underline">
              Consultar texto oficial <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </article>
          <article className="border border-slate-800 bg-[#0d1117] p-5 rounded-sm">
            <ShieldCheck className="w-5 h-5 text-[#dfba8f] mb-3" />
            <h2 className="text-base text-white font-medium">Como usar esta área</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Use o pré-enquadramento PT/PTS como roteiro de levantamento. A definição final de exigências,
              documentos e viabilidade deve ser conferida pelo responsável técnico nas normas vigentes.
            </p>
          </article>
        </div>
      </div>
    </AdminLayout>
  )
}
