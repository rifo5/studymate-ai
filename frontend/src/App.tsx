import { useEffect, useState } from 'react'
import api from './api'
import Pomodoro from './Pomodoro'
import PdfAnaliz from './PdfAnaliz'


interface Gorev {
  id: number
  baslik: string
  oncelik: string
  tamamlandi: boolean
}

type Filtre = 'hepsi' | 'aktif' | 'tamamlanan'

function App() {
  const [gorevler, setGorevler] = useState<Gorev[]>([])
  const [yeniBaslik, setYeniBaslik] = useState('')
  const [yeniOncelik, setYeniOncelik] = useState('orta')
  const [filtre, setFiltre] = useState<Filtre>('hepsi')
  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null)
  const [duzenlenenBaslik, setDuzenlenenBaslik] = useState('')

  const gorevleriGetir = () => {
    api.get('/gorevler').then((response) => {
      setGorevler(response.data.gorevler)
    })
  }

  useEffect(() => {
    gorevleriGetir()
  }, [])

  const gorevEkle = () => {
    if (yeniBaslik.trim() === '') return

    api.post('/gorev-ekle', {
      baslik: yeniBaslik,
      oncelik: yeniOncelik,
    }).then(() => {
      setYeniBaslik('')
      setYeniOncelik('orta')
      gorevleriGetir()
    })
  }

  const gorevSil = (id: number) => {
    api.delete(`/gorev-sil/${id}`).then(() => {
      gorevleriGetir()
    })
  }

  const gorevTamamla = (id: number) => {
    api.patch(`/gorev-tamamla/${id}`).then(() => {
      gorevleriGetir()
    })
  }

  const enterIleEkle = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      gorevEkle()
    }
  }

  const duzenlemeyeBasla = (gorev: Gorev) => {
    setDuzenlenenId(gorev.id)
    setDuzenlenenBaslik(gorev.baslik)
  }

  const duzenlemeyiIptalEt = () => {
    setDuzenlenenId(null)
    setDuzenlenenBaslik('')
  }

  const duzenlemeyiKaydet = (gorev: Gorev) => {
    if (duzenlenenBaslik.trim() === '') return

    api.put(`/gorev-guncelle/${gorev.id}`, {
      baslik: duzenlenenBaslik,
      oncelik: gorev.oncelik,
    }).then(() => {
      setDuzenlenenId(null)
      setDuzenlenenBaslik('')
      gorevleriGetir()
    })
  }

  const duzenlemeTusu = (e: React.KeyboardEvent<HTMLInputElement>, gorev: Gorev) => {
    if (e.key === 'Enter') {
      duzenlemeyiKaydet(gorev)
    } else if (e.key === 'Escape') {
      duzenlemeyiIptalEt()
    }
  }

  const renkler: Record<string, string> = {
    yuksek: 'border-red-500 text-red-400',
    orta: 'border-yellow-500 text-yellow-400',
    dusuk: 'border-green-500 text-green-400',
  }

  const filtrelenmisGorevler = gorevler.filter((gorev) => {
    if (filtre === 'aktif') return !gorev.tamamlandi
    if (filtre === 'tamamlanan') return gorev.tamamlandi
    return true
  })

  const toplamSayisi = gorevler.length
  const tamamlananSayisi = gorevler.filter((g) => g.tamamlandi).length
  const aktifSayisi = toplamSayisi - tamamlananSayisi
  const yuzde = toplamSayisi === 0 ? 0 : Math.round((tamamlananSayisi / toplamSayisi) * 100)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-950 text-white p-8">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-emerald-400">
            StudyMate AI
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Bugün de bir adım daha ileri gidiyorsun 🚀
          </p>
        </div>

        <div className="grid grid-cols-4 gap-3 mb-6">
          <div className="bg-slate-800/60 backdrop-blur rounded-xl p-3 text-center shadow-lg">
            <div className="text-2xl font-bold text-white">{toplamSayisi}</div>
            <div className="text-xs text-slate-400 mt-1">Toplam</div>
          </div>
          <div className="bg-slate-800/60 backdrop-blur rounded-xl p-3 text-center shadow-lg">
            <div className="text-2xl font-bold text-yellow-400">{aktifSayisi}</div>
            <div className="text-xs text-slate-400 mt-1">Aktif</div>
          </div>
          <div className="bg-slate-800/60 backdrop-blur rounded-xl p-3 text-center shadow-lg">
            <div className="text-2xl font-bold text-emerald-400">{tamamlananSayisi}</div>
            <div className="text-xs text-slate-400 mt-1">Bitti</div>
          </div>
          <div className="bg-slate-800/60 backdrop-blur rounded-xl p-3 text-center shadow-lg">
            <div className="text-2xl font-bold text-sky-400">%{yuzde}</div>
            <div className="text-xs text-slate-400 mt-1">Tamam</div>
          </div>
        </div>

        <Pomodoro />
        <PdfAnaliz />
        

        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={yeniBaslik}
            onChange={(e) => setYeniBaslik(e.target.value)}
            onKeyDown={enterIleEkle}
            placeholder="Yeni görev yaz..."
            className="flex-1 bg-slate-800 text-white p-3 rounded-lg outline-none border border-slate-700 focus:border-emerald-500 transition"
          />
          <select
            value={yeniOncelik}
            onChange={(e) => setYeniOncelik(e.target.value)}
            className="bg-slate-800 text-white p-3 rounded-lg outline-none border border-slate-700"
          >
            <option value="dusuk">Düşük</option>
            <option value="orta">Orta</option>
            <option value="yuksek">Yüksek</option>
          </select>
          <button
            onClick={gorevEkle}
            className="bg-emerald-500 hover:bg-emerald-600 active:scale-95 px-6 py-3 rounded-lg font-semibold transition"
          >
            Ekle
          </button>
        </div>

        <div className="flex gap-2 mb-6">
          {(['hepsi', 'aktif', 'tamamlanan'] as Filtre[]).map((f) => (
            <button
              key={f}
              onClick={() => setFiltre(f)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                filtre === f
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {f === 'hepsi' ? 'Hepsi' : f === 'aktif' ? 'Aktif' : 'Tamamlanan'}
            </button>
          ))}
        </div>

        {filtrelenmisGorevler.length === 0 ? (
          <p className="text-slate-500 text-center mt-10">
            {filtre === 'hepsi'
              ? 'Henüz görev yok, yukarıdan ekleyebilirsin ✍️'
              : filtre === 'aktif'
              ? 'Aktif görev yok, hepsi tamamlanmış! 🎉'
              : 'Henüz tamamlanan görev yok.'}
          </p>
        ) : (
          <ul className="space-y-3">
            {filtrelenmisGorevler.map((gorev, index) => {
              const renk = renkler[gorev.oncelik] || 'border-slate-500 text-slate-400'
              const duzenleniyorMu = duzenlenenId === gorev.id

              return (
                <li
                  key={gorev.id}
                  style={{ animationDelay: `${index * 50}ms` }}
                  className={`animate-[fadeIn_0.4s_ease-out_forwards] opacity-0 bg-slate-800/60 backdrop-blur p-4 rounded-xl flex justify-between items-center border-l-4 ${renk} hover:bg-slate-800 transition shadow-lg`}
                >
                  <div className="flex items-center gap-3 flex-1">
                    <input
                      type="checkbox"
                      checked={gorev.tamamlandi}
                      onChange={() => gorevTamamla(gorev.id)}
                      className="w-5 h-5 accent-emerald-500 cursor-pointer flex-shrink-0"
                    />

                    {duzenleniyorMu ? (
                      <input
                        type="text"
                        value={duzenlenenBaslik}
                        onChange={(e) => setDuzenlenenBaslik(e.target.value)}
                        onKeyDown={(e) => duzenlemeTusu(e, gorev)}
                        onBlur={() => duzenlemeyiKaydet(gorev)}
                        autoFocus
                        className="flex-1 bg-slate-900 text-white px-2 py-1 rounded outline-none border border-emerald-500"
                      />
                    ) : (
                      <div
                        onDoubleClick={() => duzenlemeyeBasla(gorev)}
                        className="cursor-text"
                        title="Düzenlemek için çift tıkla"
                      >
                        <span
                          className={`font-semibold ${
                            gorev.tamamlandi ? 'line-through text-slate-500' : 'text-white'
                          }`}
                        >
                          {gorev.baslik}
                        </span>
                        <span className={`ml-3 text-sm ${renk}`}>({gorev.oncelik})</span>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 flex-shrink-0">
                    {!duzenleniyorMu && (
                      <button
                        onClick={() => duzenlemeyeBasla(gorev)}
                        className="bg-slate-700 hover:bg-slate-600 active:scale-95 px-3 py-1 rounded-lg text-sm transition"
                      >
                        ✏️
                      </button>
                    )}
                    <button
                      onClick={() => gorevSil(gorev.id)}
                      className="bg-red-500/80 hover:bg-red-600 active:scale-95 px-3 py-1 rounded-lg text-sm text-white transition"
                    >
                      Sil
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

export default App