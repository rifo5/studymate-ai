# StudyMate AI - Backend
# Author: Rıfat Talha Keşkek

import os
import tempfile
from collections import defaultdict
from datetime import date

from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import engine, get_db
import models
from ai_service import analiz_et, PDFAnalizHatasi
from schemas import AnalizSonucu


# Veritabanı tablolarını oluştur
models.Base.metadata.create_all(bind=engine)


# FastAPI uygulamamızı oluşturuyoruz
app = FastAPI(
    title="StudyMate AI",
    description="AI-powered learning assistant for students",
    version="0.3.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Gorev (Task) CRUD - V1'e kadar dondurulmus ozellik, yeni ekleme yapilmiyor
# ---------------------------------------------------------------------------

class YeniGorev(BaseModel):
    baslik: str
    oncelik: str = "normal"


@app.get("/")
def root():
    return {
        "message": "Merhaba! StudyMate AI'a hoş geldin! 🎓",
        "developer": "Rıfat Talha Keşkek",
        "status": "running",
        "version": "0.3.0 - PDF analiz motoru eklendi!"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "message": "Server çalışıyor ✅"
    }


@app.get("/gorevler")
def gorevler(db: Session = Depends(get_db)):
    tum_gorevler = db.query(models.Gorev).all()
    return {
        "toplam": len(tum_gorevler),
        "gorevler": tum_gorevler
    }


@app.post("/gorev-ekle")
def gorev_ekle(gorev: YeniGorev, db: Session = Depends(get_db)):
    yeni_gorev = models.Gorev(
        baslik=gorev.baslik,
        oncelik=gorev.oncelik
    )
    db.add(yeni_gorev)
    db.commit()
    db.refresh(yeni_gorev)
    return {
        "mesaj": f"'{gorev.baslik}' görevi eklendi! ✅",
        "yeni_gorev": yeni_gorev
    }


@app.delete("/gorev-sil/{gorev_id}")
def gorev_sil(gorev_id: int, db: Session = Depends(get_db)):
    gorev = db.query(models.Gorev).filter(models.Gorev.id == gorev_id).first()
    if not gorev:
        raise HTTPException(status_code=404, detail="Bu ID'de görev yok!")

    silinen_baslik = gorev.baslik
    db.delete(gorev)
    db.commit()
    return {
        "mesaj": f"'{silinen_baslik}' silindi! 🗑️"
    }


@app.put("/gorev-guncelle/{gorev_id}")
def gorev_guncelle(gorev_id: int, yeni_bilgi: YeniGorev, db: Session = Depends(get_db)):
    gorev = db.query(models.Gorev).filter(models.Gorev.id == gorev_id).first()
    if not gorev:
        raise HTTPException(status_code=404, detail="Bu ID'de görev yok!")

    eski_baslik = gorev.baslik
    gorev.baslik = yeni_bilgi.baslik
    gorev.oncelik = yeni_bilgi.oncelik
    db.commit()
    db.refresh(gorev)
    return {
        "mesaj": f"'{eski_baslik}' → '{gorev.baslik}' olarak güncellendi! ✏️",
        "guncellenen": gorev
    }


@app.patch("/gorev-tamamla/{gorev_id}")
def gorev_tamamla(gorev_id: int, db: Session = Depends(get_db)):
    gorev = db.query(models.Gorev).filter(models.Gorev.id == gorev_id).first()
    if not gorev:
        raise HTTPException(status_code=404, detail="Bu ID'de görev yok!")

    gorev.tamamlandi = not gorev.tamamlandi
    db.commit()
    db.refresh(gorev)
    return {
        "mesaj": f"'{gorev.baslik}' {'tamamlandı ✅' if gorev.tamamlandi else 'tamamlanmadı olarak işaretlendi 🔄'}",
        "guncellenen": gorev
    }


# ---------------------------------------------------------------------------
# PDF Analiz Motoru (V0 - asil ozellik)
# ---------------------------------------------------------------------------

# Cok basit, bellek-ici gunluk kullanim limiti (IP bazli).
# NOT: Sunucu yeniden baslayinca sifirlanir, birden fazla instance'da calismaz.
# Bu V0/local test icin yeterli - gercek deploy'dan once DB'ye tasinmali.
GUNLUK_LIMIT = 10
_kullanim_sayaci = defaultdict(lambda: {"tarih": date.today(), "adet": 0})


def _limit_kontrol_et(ip: str):
    kayit = _kullanim_sayaci[ip]
    if kayit["tarih"] != date.today():
        kayit["tarih"] = date.today()
        kayit["adet"] = 0
    if kayit["adet"] >= GUNLUK_LIMIT:
        raise HTTPException(
            status_code=429,
            detail=f"Günlük analiz limitine ({GUNLUK_LIMIT}) ulaştın. Yarın tekrar dene."
        )
    kayit["adet"] += 1


@app.post("/analiz-et", response_model=AnalizSonucu)
async def pdf_analiz_et(request: Request, dosya: UploadFile = File(...)):
    if dosya.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Sadece PDF dosyası kabul ediliyor.")

    istemci_ip = request.client.host if request.client else "bilinmiyor"
    _limit_kontrol_et(istemci_ip)

    # Gecici dosyaya yaz (pdfplumber dosya yolu bekliyor)
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        icerik = await dosya.read()

        # 20MB ustu dosyalari reddet - hem maliyet hem timeout riski
        if len(icerik) > 20 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Dosya çok büyük (20MB üstü).")

        tmp.write(icerik)
        gecici_yol = tmp.name

    try:
        sonuc = analiz_et(gecici_yol)
        return sonuc
    except PDFAnalizHatasi as e:
        raise HTTPException(status_code=422, detail=str(e))
    finally:
        os.unlink(gecici_yol)
