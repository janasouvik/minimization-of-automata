<div align="center">

<img src="assets/favicon-512.png" width="120" height="120" alt="DFA Minimizör Logo"/>
# DFA Minimizör

**Tablo doldurma algoritması ile DFA durum minimizasyonu**

[![Demo](https://img.shields.io/badge/demo-live-d4a72c?style=flat-square&logo=github)](https://YOUR_USERNAME.github.io/dfa-minimizer)
[![License](https://img.shields.io/badge/license-MIT-39d0c8?style=flat-square)](#)
[![Vanilla JS](https://img.shields.io/badge/vanilla-javascript-58a6ff?style=flat-square&logo=javascript&logoColor=white)](#)

</div>

---

## Nedir?

Verilen bir Deterministik Sonlu Otomatı (DFA), **tablo doldurma (table filling)** algoritması kullanarak mümkün olan en az durum sayısına sahip eşdeğer DFA'ya dönüştüren web uygulaması. Minimizasyon süreci adım adım görselleştirilir; sonuç orijinal DFA ile karşılaştırmalı olarak grafik üzerinde gösterilir.

> Biçimsel Diller ve Otomata dersi — Proje No: 2

---

## Demo

**→ [YOUR_USERNAME.github.io/dfa-minimizer](https://YOUR_USERNAME.github.io/dfa-minimizer)**

Kurulum gerekmez. `index.html` dosyasını tarayıcıda açarak da çalıştırabilirsiniz.

---

## Özellikler

| | |
|---|---|
| **Tablo doldurma algoritması** | Temel işaretleme + yayılım iterasyonları + Union-Find birleştirme |
| **Adım adım açıklama** | Her iterasyonda hangi çiftin neden işaretlendiği listelenir |
| **Ayrım tablosu** | Tüm durum çiftleri için ✕ / ≡ matrisi |
| **Grafik çizimi** | Orijinal ve minimum DFA canvas üzerinde karşılaştırmalı gösterim |
| **Dizi testi** | Minimize edilmiş DFA'da giriş dizisi test edilir; geçiş izi ve red/kabul nedeni gösterilir |
| **Erişilebilirlik analizi** | BFS ile başlangıçtan erişilemeyen durumlar tespit edilir |
| **JSON desteği** | DFA dosyadan yüklenir; örnek JSON indirilebilir |
| **4 hazır örnek** | Tek tıkla yüklenebilen örnek DFA'lar |

---

## Kullanım

### Elle Giriş

Sol panele DFA tanımını girin:

| Alan | Format | Örnek |
|---|---|---|
| Durumlar | virgülle ayrılmış | `q0, q1, q2, q3` |
| Alfabe | virgülle ayrılmış | `a, b` |
| Geçiş Fonksiyonu | her satıra bir kural | `q0,a=q1` |
| Başlangıç Durumu | tek durum adı | `q0` |
| Kabul Durumları | virgülle ayrılmış | `q2, q3` |

**MİNİMİZE ET** butonuna basın. Sonuçlar Özet, Ayrım Tablosu, Adım Adım, Grafik ve Dizi Testi sekmelerinden incelenebilir.

### JSON ile Giriş

**⇓ Örnek** butonuyla örnek JSON indirin, düzenleyin ve **⇑ JSON Yükle** ile aktarın.

```json
{
  "states":       ["q0", "q1", "q2", "q3"],
  "alphabet":     ["a", "b"],
  "startState":   "q0",
  "acceptStates": ["q2", "q3"],
  "transitions": {
    "q0": { "a": "q1", "b": "q0" },
    "q1": { "a": "q2", "b": "q0" },
    "q2": { "a": "q2", "b": "q3" },
    "q3": { "a": "q2", "b": "q0" }
  }
}
```

---

## Algoritma

Tablo doldurma üç aşamada çalışır:

1. **Temel işaretleme** — biri kabul, diğeri kabul-dışı olan tüm `(p, q)` çiftleri işaretlenir.
2. **Yayılım** — herhangi bir `a` sembolü için `δ(p,a)` ve `δ(q,a)` işaretliyse `(p,q)` de işaretlenir; değişme durmayana kadar tekrar eder.
3. **Birleştirme** — işaretlenmemiş çiftler eşdeğerdir. Union-Find ile gruplandırılır, her grup tek durum olarak temsil edilir.

---

## Proje Yapısı

```
dfa-minimizer/
├── index.html          # HTML iskeleti
├── assets/
│   └── favicon.svg     # Site ikonu
├── css/
│   └── style.css       # Stiller
├── js/
│   └── app.js          # Tüm uygulama mantığı
└── README.md
```

---

## Teknolojiler

- Vanilla JavaScript (ES6+) — sıfır bağımlılık
- HTML5 Canvas — DFA grafik çizimi
- IBM Plex Mono / IBM Plex Sans (Google Fonts)
