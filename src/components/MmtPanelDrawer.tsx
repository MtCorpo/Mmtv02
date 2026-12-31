import React, { useState } from 'react';
import { X, ShieldCheck, Mail, EyeOff, Building2, BadgeCheck, Scale, Car, HeartHandshake, BellRing, FileCheck2 } from 'lucide-react';

type Tab = 'login' | 'licencje' | 'zaopatrzenie' | 'leasing' | 'opieka' | 'rekrutacja' | 'wizyty' | 'compliance' | 'ziomek';

export function MmtPanelDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('login');
  const [notice, setNotice] = useState('');
  const [email, setEmail] = useState('');
  const [lease, setLease] = useState({ rola: 'Lekarz', licencja: '', nip: '', certyfikat: false });
  const [recruit, setRecruit] = useState({ kategoria: 'Medyk / lekarz', licencja: '', certyfikat: false, brakKar: false });
  const [visit, setVisit] = useState({ specjalista: 'Stomatolog', miasto: '', tryb: 'Wizyta w gabinecie', termin: '' });
  const [geo, setGeo] = useState('');
  if (!open) return null;
  const tabs: { id: Tab; label: string }[] = [
    { id: 'login', label: 'Logowanie' },
    { id: 'licencje', label: 'Licencje' },
    { id: 'zaopatrzenie', label: 'Zaopatrzenie' },
    { id: 'leasing', label: 'Leasing EV' },
    { id: 'opieka', label: 'Opieka i seniorzy' },
    { id: 'rekrutacja', label: 'Rekrutacja medyków' },
    { id: 'wizyty', label: 'Wizyty prywatne' },
    { id: 'compliance', label: 'Compliance marketplace' },
    { id: 'ziomek', label: 'Ziomek AI doradca' },
  ];
  const card = 'rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm';
  const input = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-600';
  const btn = 'rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700';
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-white/95 sm:items-center" role="dialog" aria-modal="true" aria-label="Panel MMT">
      <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-[#f4faf7] p-4 text-slate-900 shadow-2xl sm:rounded-3xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Micro Med Therapeticus · MMT</p>
            <h2 className="text-2xl font-extrabold">Platforma partnerska — jasno i bezpiecznie</h2>
            <p className="mt-1 text-sm text-slate-600">Operator: Daniel Leśniak · MicroTechCorpo (MTC)</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Zamknij panel MMT" className="rounded-full border border-slate-300 bg-white p-2"><X className="h-5 w-5" /></button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === t.id ? 'bg-emerald-600 text-white' : 'border border-emerald-200 bg-white text-emerald-800'}`}>{t.label}</button>
          ))}
        </div>

        {notice && <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">{notice}</div>}

        {tab === 'login' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <section className={card}>
              <EyeOff className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Wejście anonimowe</h3>
              <p className="mt-1 text-sm text-slate-600">Bez konta i bez social mediów. Sesja lokalna, brak zbierania danych — także reklamowych i dla innych podmiotów.</p>
              <button type="button" className={`${btn} mt-3`} onClick={() => setNotice('Tryb anonimowy aktywny lokalnie. MMT nie zbiera Twoich danych.')}>Wejdź anonimowo</button>
            </section>
            <section className={card}>
              <Mail className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Konto e-mail</h3>
              <p className="mt-1 text-sm text-slate-600">Tylko adres e-mail z rejestracji, zabezpieczony. Logowanie ruszy po podpięciu Firebase przez operatora.</p>
              <input className={`${input} mt-3`} type="email" placeholder="adres e-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button type="button" className={`${btn} mt-2`} onClick={() => setNotice(email ? 'Adres przyjęty do rejestracji po aktywacji Firebase. Nic nie wysłano.' : 'Wpisz adres e-mail.')}>Zarejestruj e-mail</button>
            </section>
            <section className={card}>
              <Building2 className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Weryfikacja pacjenta</h3>
              <p className="mt-1 text-sm text-slate-600">Karta emeryta/rencisty lub numer ubezpieczenia weryfikuje wyłącznie właściwa placówka — przekierujemy Cię do niej. MMT nie widzi i nie przechowuje tych danych.</p>
              <button type="button" className={`${btn} mt-3`} onClick={() => setNotice('Weryfikacja odbywa się w placówce. MMT nie ma wglądu w dane medyczne ani karty leczenia.')}>Przejdź do placówki</button>
            </section>
            <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 sm:col-span-3">
              <ShieldCheck className="mr-2 inline h-5 w-5 text-emerald-700" />
              MMT jest platformą. Dane medyczne zostają w bazach placówek i lekarzy — bez dostępu MMT do chorób, kart leczenia i danych poufnych.
            </p>
          </div>
        )}

        {tab === 'licencje' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <section className={card}>
              <BadgeCheck className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Licencje i koncesje partnerów</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                <li>Certyfikaty autentyczności produktów</li>
                <li>Certyfikaty lekarzy i całej załogi</li>
                <li>Weryfikacja numeru licencji, NIP i certyfikatu partnera</li>
                <li>Koncesje i pozwolenia po stronie licencjobiorcy, zgodnie z prawem kraju</li>
              </ul>
            </section>
            <section className={card}>
              <Scale className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Codzienna analiza regulacji</h3>
              <p className="mt-1 text-sm text-slate-600">Interfejs powiadomień o zmianach przepisów, opcjach przebranżowienia i rozwoju lokalnej sieci. Automatyczny backend analizy jest w przygotowaniu — komunikaty wymagają weryfikacji prawnej przed publikacją.</p>
              <button type="button" className={`${btn} mt-3`} onClick={() => setNotice('Powiadomienia regulacyjne: interfejs gotowy, backend analizy w przygotowaniu.')}>Włącz powiadomienia</button>
            </section>
          </div>
        )}


        {tab === 'zaopatrzenie' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <section className={card}>
              <BadgeCheck className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Partnerzy zaopatrzenia na wyłączność</h3>
              <p className="mt-1 text-sm text-slate-600">Preferowani producenci, którzy bez wahania wstawiają symbolikę MTC/MMT i dostarczają wszystko tam, gdzie trzeba — zgodnie z prawem i licencjami naszych klientów.</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                <li>Leki — wyłącznie legalne kanały apteczne i hurtowe</li>
                <li>Susze — wyłącznie tam, gdzie legalne, na receptę/licencję klienta</li>
                <li>Kosmetyki</li>
                <li>Akcesoria</li>
                <li>Wapy i urządzenia</li>
              </ul>
            </section>
            <section className={card}>
              <ShieldCheck className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Zasady dostaw</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                <li>Dostawy zgodne z prawem kraju i licencjami klientów</li>
                <li>Certyfikaty autentyczności produktów i producentów</li>
                <li>Symbolika MTC/MMT na produktach partnerów na wyłączność</li>
                <li>Bez sprzedaży substancji poza legalnymi kanałami</li>
                <li>Bez porad medycznych — decyzje medyczne po stronie lekarzy i placówek</li>
              </ul>
              <button type="button" className={`${btn} mt-3`} onClick={() => setNotice('Partner zaopatrzenia: zgłoszenie do weryfikacji licencji i certyfikatów. Nic nie wysłano automatycznie.')}>Zgłoś partnerstwo</button>
            </section>
          </div>
        )}

        {tab === 'leasing' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <section className={card}>
              <Car className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Pojazdy EV od ręki</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                <li>Partnerstwo produkcji i stałego leasingu pojazdów elektrycznych</li>
                <li>Biały kolor, oznaczenia jasną zielenią: zaopatrzenie / usługi medyczne</li>
                <li>Klimatyzowany schowek zabezpieczający</li>
                <li>Oznaczenia funkcji medycznej: szyba tył, lewy i prawy bok</li>
                <li>Przystosowanie do uprzywilejowania: sygnalizacja dźwiękowa i świetlna, zgodnie z przepisami</li>
              </ul>
            </section>
            <section className={card}>
              <FileCheck2 className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Uproszczony leasing</h3>
              <p className="mt-1 text-sm text-slate-600">Dla medyków, lekarzy i właścicieli przychodni. Umowa bezpośrednio klient–leasingodawca; MMT nie jest stroną leasingu.</p>
              <div className="mt-3 grid gap-2">
                <select className={input} value={lease.rola} onChange={(e) => setLease({ ...lease, rola: e.target.value })}>
                  <option>Lekarz</option><option>Medyk / pielęgniarka</option><option>Właściciel przychodni</option><option>Apteka / kurier medyczny</option>
                </select>
                <input className={input} placeholder="Numer licencji" value={lease.licencja} onChange={(e) => setLease({ ...lease, licencja: e.target.value })} />
                <input className={input} placeholder="NIP" value={lease.nip} onChange={(e) => setLease({ ...lease, nip: e.target.value })} />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={lease.certyfikat} onChange={(e) => setLease({ ...lease, certyfikat: e.target.checked })} /> Posiadam certyfikat zawodowy do weryfikacji</label>
                <button type="button" className={btn} onClick={() => setNotice(lease.licencja && lease.nip && lease.certyfikat ? 'Wniosek przygotowany do weryfikacji przez partnera leasingowego. Nic nie wysłano automatycznie.' : 'Uzupełnij numer licencji, NIP i certyfikat.')}>Przygotuj wniosek</button>
              </div>
            </section>
          </div>
        )}

        {tab === 'opieka' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <section className={card}>
              <HeartHandshake className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Obsługa i kurierzy 24/7</h3>
              <p className="mt-1 text-sm text-slate-600">Obsługa sanitarno-medyczna i pielęgniarska wraz z obsługą kurierską bez ograniczeń czasu. Dodatkowe rozwiązanie i dochód dla obsługi w systemie partnerów.</p>
            </section>
            <section className={card}>
              <BellRing className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Emeryci i renciści</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                <li>Rabaty na usługi opieki medycznej — wysokość do decyzji operatora</li>
                <li>Dostawa leków gratis w programie senioralnym</li>
                <li>Przypomnienia o lekach i stanie zapasów ustawiane przez pacjenta w placówce/aptece</li>
              </ul>
              <button type="button" className={`${btn} mt-3`} onClick={() => setNotice('Program senioralny: rabat do decyzji operatora, dostawa leków gratis, przypomnienia przez placówkę. MMT nie przechowuje danych o lekach.')}>Zgłoś zainteresowanie</button>
            </section>
          </div>
        )}
        {tab === 'rekrutacja' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <section className={card}>
              <BadgeCheck className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Kto może się zarejestrować</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                <li>Medycy i lekarze, w tym lekarze emerytowani — teleporady jako dodatkowy dochód, nieregulowany czas pracy</li>
                <li>Pielęgniarze i pielęgniarki, rehabilitanci</li>
                <li>Opiekunowie osób starszych i niepełnosprawnych, opiekunowie medyczni</li>
                <li>Operatorzy karetek i kierowcy pojazdów uprzywilejowanych</li>
                <li>Wizyty domowe oraz telemedycyna wideo</li>
              </ul>
            </section>
            <section className={card}>
              <FileCheck2 className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Warunki rejestracji</h3>
              <p className="mt-1 text-sm text-slate-600">Wymagane: licencja lub certyfikaty, świadectwa i uprawnienia właściwej kategorii albo potwierdzone szkolenia opieki. Rejestracja tylko dla osób bez kar dyscyplinarnych.</p>
              <div className="mt-3 grid gap-2">
                <select className={input} value={recruit.kategoria} onChange={(e) => setRecruit({ ...recruit, kategoria: e.target.value })}>
                  <option>Medyk / lekarz</option><option>Lekarz emerytowany — teleporady</option><option>Pielęgniarz / pielęgniarka</option><option>Rehabilitant</option><option>Opiekun osób starszych / niepełnosprawnych</option><option>Opiekun medyczny</option><option>Operator karetki / pojazd uprzywilejowany</option><option>Wizyty domowe</option><option>Telemedycyna wideo</option>
                </select>
                <input className={input} placeholder="Numer licencji / uprawnień" value={recruit.licencja} onChange={(e) => setRecruit({ ...recruit, licencja: e.target.value })} />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={recruit.certyfikat} onChange={(e) => setRecruit({ ...recruit, certyfikat: e.target.checked })} /> Posiadam certyfikaty / świadectwa / szkolenia do weryfikacji</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={recruit.brakKar} onChange={(e) => setRecruit({ ...recruit, brakKar: e.target.checked })} /> Oświadczam brak kar dyscyplinarnych</label>
                <button type="button" className={btn} onClick={() => setNotice(recruit.licencja && recruit.certyfikat && recruit.brakKar ? 'Zgłoszenie przygotowane do weryfikacji licencji i certyfikatów. Nic nie wysłano automatycznie.' : 'Uzupełnij numer licencji, certyfikaty i oświadczenie o braku kar dyscyplinarnych.')}>Zarejestruj zgłoszenie</button>
              </div>
            </section>
          </div>
        )}

        {tab === 'wizyty' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <section className={card}>
              <Building2 className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Prywatne wizyty — stomatolodzy i psychiatrzy</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                <li>Umawianie wizyt prywatnych z automatyzacją terminów i przypomnieniami</li>
                <li>Geolokalizacja: najbliższy gabinet i dostępność w okolicy pacjenta</li>
                <li>Bezkonfliktowy rozwój platformy globalnej — terminy bez kolizji między gabinetami</li>
                <li>Dane medyczne tylko w bazach gabinetów i lekarzy, MMT bez wglądu</li>
              </ul>
              <button type="button" className={`${btn} mt-3`} onClick={() => {
                if (!navigator.geolocation) { setGeo('Geolokalizacja niedostępna w tej przeglądarce.'); return; }
                navigator.geolocation.getCurrentPosition(
                  () => setGeo('Lokalizacja pobrana lokalnie — pokażemy najbliższe gabinety po podpięciu partnerów.'),
                  () => setGeo('Brak zgody na lokalizację — wybierz miasto ręcznie.'),
                );
              }}>Użyj mojej lokalizacji</button>
              {geo && <p className="mt-2 text-sm text-slate-600">{geo}</p>}
            </section>
            <section className={card}>
              <BellRing className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Umów termin</h3>
              <div className="mt-3 grid gap-2">
                <select className={input} value={visit.specjalista} onChange={(e) => setVisit({ ...visit, specjalista: e.target.value })}>
                  <option>Stomatolog</option><option>Psychiatra</option><option>Medyk / lekarz</option><option>Pielęgniarz / pielęgniarka</option><option>Rehabilitant</option>
                </select>
                <input className={input} placeholder="Miasto" value={visit.miasto} onChange={(e) => setVisit({ ...visit, miasto: e.target.value })} />
                <select className={input} value={visit.tryb} onChange={(e) => setVisit({ ...visit, tryb: e.target.value })}>
                  <option>Wizyta w gabinecie</option><option>Teleporada wideo</option><option>Wizyta domowa</option>
                </select>
                <input className={input} type="datetime-local" value={visit.termin} onChange={(e) => setVisit({ ...visit, termin: e.target.value })} />
                <button type="button" className={btn} onClick={() => setNotice(visit.miasto && visit.termin ? `Termin przygotowany: ${visit.specjalista}, ${visit.miasto}, ${visit.tryb}. Potwierdzenie po weryfikacji dostępności gabinetu — nic nie wysłano automatycznie.` : 'Wybierz miasto i termin wizyty.')}>Przygotuj rezerwację</button>
              </div>
            </section>
          </div>
        )}

        {tab === 'compliance' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <section className={card}>
              <Scale className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Nadzór prawny marketplace</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                <li>Codzienna analiza przepisów dzień w dzień</li>
                <li>System sam blokuje usługi i produkty, których nie jesteśmy w stanie realizować zgodnie z prawem</li>
                <li>Rygor nadzoru przesyłek niezgodnych z prawem — blokada wysyłki</li>
                <li>Dostawy wyłącznie zgodnie z prawem kraju i licencjami klientów</li>
              </ul>
            </section>
            <section className={card}>
              <ShieldCheck className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Produkty zakazane do wysyłki</h3>
              <p className="mt-1 text-sm text-slate-600">Zostają wyłącznie do podglądu edukacyjno-informacyjnego — bez możliwości zakupu i wysyłki. Bez porad medycznych; decyzje medyczne po stronie lekarzy i placówek.</p>
              <button type="button" className={`${btn} mt-3`} onClick={() => setNotice('Compliance aktywne w interfejsie: blokada niezgodnych usług i przesyłek, zakazane produkty tylko do podglądu edukacyjnego.')}>Status compliance</button>
            </section>
          </div>
        )}

        {tab === 'ziomek' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <section className={card}>
              <Scale className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Ziomek — AI doradca handlowo-prawny MTC</h3>
              <p className="mt-1 text-sm text-slate-600">Zna najlepiej system MTC/MMT i działa we wszystkich językach, bez limitu rozmów w ramach platformy: licencje, przetargi, leasing, zaopatrzenie, compliance i obsługa partnerów.</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                <li>Wsparcie handlowe: oferty, licencje, cyfrowe przetargi, negocjacje</li>
                <li>Wsparcie prawne informacyjne: regulacje, certyfikaty, codzienna analiza przepisów</li>
                <li>Wielojęzyczna obsługa klientów i partnerów w 192 krajach</li>
              </ul>
            </section>
            <section className={card}>
              <ShieldCheck className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-2 font-bold">Granice doradztwa</h3>
              <p className="mt-1 text-sm text-slate-600">Ziomek jest asystentem AI, nie prawnikiem ani lekarzem. Porady prawne mają charakter wsparcia informacyjnego; sprawy wymagające uprawnień eskalujemy do prawnika, a medyczne do lekarzy i placówek. Bez zbierania danych medycznych.</p>
              <button type="button" className={`${btn} mt-3`} onClick={() => setNotice('Ziomek AI doradca handlowo-prawny MTC: wsparcie informacyjne we wszystkich językach, eskalacja do prawnika w sprawach wymagających uprawnień.')}>Porozmawiaj z Ziomkiem</button>
            </section>
          </div>
        )}

      </div>
    </div>
  );
}
