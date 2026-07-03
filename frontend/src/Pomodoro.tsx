import { useState, useEffect, useRef } from 'react'

type Mod = 'calisma' | 'kisaMola' | 'uzunMola'

function Pomodoro() {
  const [sureler, setSureler] = useState({
    calisma: 25,
    kisaMola: 5,
    uzunMola: 15,
  })
  const [mod, setMod] = useState<Mod>('calisma')
  const [kalanSaniye, setKalanSaniye] = useState(sureler.calisma * 60)
  const [calisiyorMu, setCalisiyorMu] = useState(false)
  const [bitti, setBitti] = useState(false)
  const [ayarAcik, setAyarAcik] = useState(false)
  const [tamEkran, setTamEkran] = useState(false)
  const intervalRef = useRef<number | null>(null)
  const kutuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (calisiyorMu) {
      intervalRef.current = window.setInterval(() => {
        setKalanSaniye((prev) => {
          if (prev <= 1) {
            setCalisiyorMu(false)
            setBitti(true)
            sesCal()
            bildirimGoster()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [calisiyorMu])

  const sesCal = () => {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    osc.start()
    osc.stop(ctx.currentTime + 0.6)
  }

  const bildirimGoster = () => {
    if (Notification.permission === 'granted') {
      new Notification('Süre doldu! ⏰', {
        body: mod === 'calisma' ? 'Mola zamanı! ☕' : 'Çalışmaya devam! 📚',
      })
    }
  }

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [])

  const modDegistir = (yeniMod: Mod) => {
    setMod(yeniMod)
    setKalanSaniye(sureler[yeniMod] * 60)
    setCalisiyorMu(false)
    setBitti(false)
  }

  const baslatDurdur = () => {
    if (bitti) {
      setKalanSaniye(sureler[mod] * 60)
      setBitti(false)
      setCalisiyorMu(true)
    } else {
      setCalisiyorMu(!calisiyorMu)
    }
  }

  const sifirla = () => {
    setKalanSaniye(sureler[mod] * 60)
    setCalisiyorMu(false)
    setBitti(false)
  }

  const sureGuncelle = (yeniMod: Mod, dakika: number) => {
    if (dakika < 1) return
    const yeniSureler = { ...sureler, [yeniMod]: dakika }
    setSureler(yeniSureler)
    if (mod === yeniMod) {
      setKalanSaniye(dakika * 60)
      setCalisiyorMu(false)
      setBitti(false)
    }
  }

  const tamEkraniAc = async () => {
    if (!tamEkran) {
      await kutuRef.current?.requestFullscreen()
      setTamEkran(true)
    } else {
      await document.exitFullscreen()
      setTamEkran(false)
    }
  }

  useEffect(() => {
    const handler = () => setTamEkran(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  const dakika = Math.floor(kalanSaniye / 60)
    .toString()
    .padStart(2, '0')
  const saniye = (kalanSaniye % 60).toString().padStart(2, '0')

  const modRenkleri: Record<Mod, string> = {
    calisma: 'text-emerald-400',
    kisaMola: 'text-sky-400',
    uzunMola: 'text-purple-400',
  }

  const modIsimleri: Record<Mod, string> = {
    calisma: 'Çalışma',
    kisaMola: 'Kısa Mola',
    uzunMola: 'Uzun Mola',
  }

  const modAccent: Record<Mod, { bar: string; ring: string; bubble: string; max: number }> = {
    calisma: { bar: 'bg-emerald-500', ring: 'accent-emerald-500', bubble: 'bg-emerald-500', max: 90 },
    kisaMola: { bar: 'bg-sky-500', ring: 'accent-sky-500', bubble: 'bg-sky-500', max: 30 },
    uzunMola: { bar: 'bg-purple-500', ring: 'accent-purple-500', bubble: 'bg-purple-500', max: 45 },
  }

  return (
    <div
      ref={kutuRef}
      className={`bg-slate-800/60 backdrop-blur rounded-xl p-6 mb-8 text-center shadow-lg ${
        tamEkran ? 'flex flex-col items-center justify-center min-h-screen bg-slate-900' : ''
      }`}
    >
      <div className="flex justify-center gap-2 mb-4 flex-wrap">
        {(['calisma', 'kisaMola', 'uzunMola'] as Mod[]).map((m) => (
          <button
            key={m}
            onClick={() => modDegistir(m)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
              mod === m
                ? m === 'calisma'
                  ? 'bg-emerald-500 text-white'
                  : m === 'kisaMola'
                  ? 'bg-sky-500 text-white'
                  : 'bg-purple-500 text-white'
                : 'bg-slate-700 text-slate-400'
            }`}
          >
            {modIsimleri[m]}
          </button>
        ))}
      </div>

      <div
        className={`font-bold mb-4 ${modRenkleri[mod]} ${
          tamEkran ? 'text-9xl' : 'text-6xl'
        } ${bitti ? 'animate-pulse' : ''}`}
      >
        {dakika}:{saniye}
      </div>

      {bitti && (
        <p className="text-emerald-400 font-semibold mb-4 animate-bounce">
          Süre doldu! 🎉 Tekrar başlatmak için tıkla
        </p>
      )}

      <div className="flex justify-center gap-3 mb-4">
        <button
          onClick={baslatDurdur}
          className="bg-emerald-500 hover:bg-emerald-600 active:scale-95 px-6 py-2 rounded-lg font-semibold transition"
        >
          {calisiyorMu ? 'Duraklat' : bitti ? 'Yeniden Başlat' : 'Başlat'}
        </button>
        <button
          onClick={sifirla}
          className="bg-slate-700 hover:bg-slate-600 active:scale-95 px-6 py-2 rounded-lg font-semibold transition"
        >
          Sıfırla
        </button>
        <button
          onClick={tamEkraniAc}
          className="bg-slate-700 hover:bg-slate-600 active:scale-95 px-4 py-2 rounded-lg font-semibold transition"
          title="Tam ekran"
        >
          {tamEkran ? '⤡' : '⤢'}
        </button>
        <button
          onClick={() => setAyarAcik(!ayarAcik)}
          className={`bg-slate-700 hover:bg-slate-600 active:scale-95 px-4 py-2 rounded-lg font-semibold transition duration-300 ${
            ayarAcik ? 'rotate-90' : ''
          }`}
          title="Süre ayarla"
        >
          ⚙️
        </button>
      </div>

      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          ayarAcik ? 'max-h-64 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="space-y-5 pt-3 max-w-sm mx-auto">
          {(['calisma', 'kisaMola', 'uzunMola'] as Mod[]).map((m) => {
            const accent = modAccent[m]
            const yuzde = (sureler[m] / accent.max) * 100

            return (
              <div key={m} className="text-left">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-slate-400 text-sm">{modIsimleri[m]}</span>
                  <span
                    className={`${accent.bubble} text-white text-xs font-bold px-2.5 py-1 rounded-full transition-transform duration-150 ${
                      mod === m ? 'scale-110' : ''
                    }`}
                  >
                    {sureler[m]} dk
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={accent.max}
                  value={sureler[m]}
                  onChange={(e) => sureGuncelle(m, parseInt(e.target.value))}
                  className={`w-full h-2 rounded-full appearance-none cursor-pointer bg-slate-700 ${accent.ring}`}
                  style={{
                    background: `linear-gradient(to right, currentColor ${yuzde}%, rgb(51 65 85) ${yuzde}%)`,
                  }}
                />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default Pomodoro