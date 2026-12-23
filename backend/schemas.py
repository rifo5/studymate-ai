# StudyMate AI - Analiz Cikti Semalari

from pydantic import BaseModel
from typing import List


class MuhtemelSoru(BaseModel):
    soru: str
    neden_onemli: str
    sayfa: int  # hangi sayfadan cikarildi - dogrulanabilirlik icin zorunlu


class AnalizSonucu(BaseModel):
    ders_adi_tahmini: str
    ana_temalar: List[str]
    muhtemel_sorular: List[MuhtemelSoru]
    hap_ozet: str
    toplam_sayfa: int
    kullanilan_token_tahmini: int
