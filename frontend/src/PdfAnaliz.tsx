import { useState } from 'react'
import api from './api'

interface MuhtemelSoru {
  soru: string
  neden_onemli: string
  sayfa: number
}

interface AnalizSonucu {
  ders_adi_tahmini: string
  ana_temalar: string[]
  muhtemel_sorular: MuhtemelSoru[]
  hap_ozet: string
  toplam_sayfa: number
  kullanilan_token_tahmini: number
}

function PdfAnaliz() {
  const [dosya, setDosya] = useState<File | null>(null)
  const [yukleniyor, setYukleniyor] = useState(false)
  const [sonuc, setSonuc] = useState<AnalizSonucu | null>(null)
  const [hata, setHata] = useState('')

  const dosyaSecildi = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setDosya(e.target.files[0])
      setSonuc(null)
      setHata('')
    }
  }

  const analizEt = async () => {
    if (!dosya) return
    setYukleniyor(true)
    setHata('')
    setSonuc(null)

    const formData = new FormData()
    formData.append('dosya', dosya)

    try {
      const response = await api.post('/analiz-et', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setSonuc(response.data)
    } catch (err: any) {
      setHata(err.response?.data?.detail || 'Bir hata oluştu.')
    } finally {
      setYukleniyor(false)
    }
  }

  return (
      
    <div className="bg-slate-800/60 backdrop-blur rounded-xl p-6 mb-8 shadow-lg">
      <h2 className="text-xl font-bold text-emerald-400 mb-4">📄 PDF Analiz Et</h2>

      <div className="flex gap-2 mb-4 items-center">
        <input
          type="file"
          accept="application/pdf"
          onChange={dosyaSecildi}
          className="flex-1 text-sm text-slate-300"
        />
        <button
          onClick={analizEt}
          disabled={!dosya || yukleniyor}
          className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 px-6 py-2 rounded-lg font-semibold transition"
        >
          {yukleniyor ? 'Analiz ediliyor...' : 'Analiz Et'}
        </button>
      </div>

      {hata && <p className="text-red-400 mb-4">{hata}</p>}

      {sonuc && (
        <div className="space-y-4 text-left">
          <h3 className="font-semibold text-sky-400">Ders: {sonuc.ders_adi_tahmini}</h3>

          <div>
            <h4 className="font-semibold text-slate-300 mb-1">Ana Temalar</h4>
            <ul className="list-disc list-inside text-slate-200">
              {sonuc.ana_temalar.map((tema, i) => (
                <li key={i}>{tema}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-300 mb-1">Muhtemel Sorular</h4>
            <ul className="space-y-2">
              {sonuc.muhtemel_sorular.map((s, i) => (
                <li key={i} className="bg-slate-900/50 rounded-lg p-3">
                  <p className="text-white">{s.soru}</p>
                  <p className="text-xs text-slate-400 mt-1">{s.neden_onemli} — Sayfa {s.sayfa}</p>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-300 mb-1">Hap Özet</h4>
            <p className="text-slate-200 whitespace-pre-line">{sonuc.hap_ozet}</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default PdfAnaliz