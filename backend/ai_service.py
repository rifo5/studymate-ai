# StudyMate AI - PDF Analiz Servisi (V0 - "Sinav Kurtarma Motoru")
#
# Bilinçli olarak YAPILMAYANLAR (yol haritasindaki karar geregi):
#   - Vektor veritabani / embedding / RAG YOK. GPT-4o-mini'nin context penceresi
#     (~128K token) bir ders slaydinin tamamini rahatça aliyor, retrieval'a gerek yok.
#   - OCR YOK. Taranmis/gorsel PDF'ler desteklenmiyor, kullaniciya acikca soyleniyor.
#   - Async/Celery YOK. V0 icin senkron yeterli, ileride gerekirse eklenir.

import os
import json
import pdfplumber
from openai import OpenAI
from dotenv import load_dotenv

from schemas import AnalizSonucu

load_dotenv()

MODEL = "gpt-4o-mini"

# Guvenlik/maliyet siniri: cok buyuk PDF context penceresini asabilir
MAKS_KARAKTER = 350_000  # kabaca ~90-100K token


class PDFAnalizHatasi(Exception):
    """Kullaniciya dogrudan gosterilebilecek, beklenen hata turleri icin."""
    pass


def pdf_metnini_cikar(dosya_yolu: str) -> tuple[str, int]:
    """
    PDF'den sayfa numarasi isaretli metin cikarir.
    Donen: (isaretli_metin, toplam_sayfa)
    """
    parcalar = []
    toplam_sayfa = 0

    with pdfplumber.open(dosya_yolu) as pdf:
        toplam_sayfa = len(pdf.pages)
        for i, sayfa in enumerate(pdf.pages, start=1):
            metin = sayfa.extract_text() or ""
            metin = metin.strip()
            if metin:
                parcalar.append(f"\n[SAYFA {i}]\n{metin}")

    tam_metin = "".join(parcalar)

    if not tam_metin.strip():
        raise PDFAnalizHatasi(
            "Bu PDF'den metin çıkarılamadı. Muhtemelen taranmış (scanned) bir "
            "belge — StudyMate şu an sadece dijital/yazılı metin içeren PDF'leri "
            "destekliyor, görsel/taranmış slaytları değil."
        )

    if len(tam_metin) > MAKS_KARAKTER:
        tam_metin = tam_metin[:MAKS_KARAKTER]

    return tam_metin, toplam_sayfa


def _token_tahmini(metin: str) -> int:
    # tiktoken kurulu degilse kaba tahmine dus (4 karakter ~ 1 token)
    try:
        import tiktoken
        enc = tiktoken.encoding_for_model("gpt-4o-mini")
        return len(enc.encode(metin))
    except Exception:
        return len(metin) // 4


SISTEM_PROMPTU = """Sen bir üniversite öğrencisine sınav öncesi yardım eden bir
çalışma asistanısın. Sana bir ders slaydının/notunun metni verilecek, metin
[SAYFA N] etiketleriyle işaretli.

Görevin, SADECE verilen metne dayanarak (uydurma, halüsinasyon yapma) şunları
üretmek:
1. ana_temalar: Bu materyalde işlenen 3-5 ana konu başlığı.
2. muhtemel_sorular: Sınavda çıkması muhtemel 5 soru. Her biri için hangi
   sayfadan çıkarıldığını (sayfa alanı) ve neden önemli olduğunu kısaca yaz.
3. hap_ozet: Sınavdan 1 saat önce okunacak, en fazla 1 sayfalık (300-400 kelime)
   yoğunlaştırılmış özet.
4. ders_adi_tahmini: Metinden anladığın kadarıyla dersin/konunun adı.

KURAL: Her soru için mutlaka gerçek bir sayfa numarası ver (metindeki [SAYFA N]
etiketlerinden). Sayfa numarası uydurma, metinde görmediğin bir şeyi ana_temalar
veya sorulara ekleme. Emin olmadığın yerlerde daha genel ama metne sadık kal.

Yanıtını SADECE şu JSON şemasına uygun ver, başka hiçbir açıklama ekleme:
{
  "ders_adi_tahmini": "string",
  "ana_temalar": ["string", ...],
  "muhtemel_sorular": [
    {"soru": "string", "neden_onemli": "string", "sayfa": int}, ...
  ],
  "hap_ozet": "string"
}
"""


def analiz_et(dosya_yolu: str) -> AnalizSonucu:
    isaretli_metin, toplam_sayfa = pdf_metnini_cikar(dosya_yolu)
    token_tahmini = _token_tahmini(isaretli_metin)

    if not os.getenv("OPENAI_API_KEY"):
        raise PDFAnalizHatasi(
            "Sunucuda OPENAI_API_KEY tanımlı değil. backend/.env dosyasına "
            "kendi OpenAI API key'ini eklemen gerekiyor (.env.example'a bak)."
        )

    # Istemci burada olusturulur ki key olmadan da sunucu acilabilsin
    client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    yanit = client.chat.completions.create(
        model=MODEL,
        response_format={"type": "json_object"},
        temperature=0.3,
        messages=[
            {"role": "system", "content": SISTEM_PROMPTU},
            {"role": "user", "content": isaretli_metin},
        ],
    )

    try:
        veri = json.loads(yanit.choices[0].message.content)
    except (json.JSONDecodeError, IndexError, AttributeError) as e:
        raise PDFAnalizHatasi(f"AI yanıtı işlenemedi: {e}")

    return AnalizSonucu(
        ders_adi_tahmini=veri.get("ders_adi_tahmini", "Bilinmiyor"),
        ana_temalar=veri.get("ana_temalar", []),
        muhtemel_sorular=veri.get("muhtemel_sorular", []),
        hap_ozet=veri.get("hap_ozet", ""),
        toplam_sayfa=toplam_sayfa,
        kullanilan_token_tahmini=token_tahmini,
    )
