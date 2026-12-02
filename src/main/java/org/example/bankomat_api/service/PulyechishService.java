package org.example.bankomat_api.service;

import org.example.bankomat_api.model.Client;
import org.example.bankomat_api.repository.ClientRepository;
import org.example.bankomat_api.repository.TransactionRepository;
import org.springframework.stereotype.Service;

@Service
public class PulyechishService {

    private final ClientRepository repo;
    private final KomissiyaService komissiya;
    private final TarixService tarix;

    // DI: Spring ikkala bean'ni ham o'zi beradi
    public PulyechishService(ClientRepository repo, KomissiyaService komissiya, TarixService tarix) {
        this.repo = repo;
        this.komissiya = komissiya;
        this.tarix = tarix;
    }

    public Client yechish(String karta, String pin, long summaSom) {
        Client c = repo.findByCardNumber(karta)
                .orElseThrow(() -> new IllegalArgumentException("Karta topilmadi"));

        // 2. Karta va PIN tekshiruvi
        if (!c.isStatus()) {
            throw new IllegalArgumentException("Karta bloklangan");
        }
        if (!c.getPin().equals(pin)) {
            throw new IllegalArgumentException("PIN noto'g'ri");
        }

        // 3. Summa tekshiruvi
        if (summaSom <= 0) {
            throw new IllegalArgumentException("Summa musbat bo'lishi kerak");
        }
        if (summaSom % 5000 != 0) {
            throw new IllegalArgumentException("Summa 5000 ga karrali bo'lishi kerak");
        }

        // 4. Tiyinga o'tkazish va komissiya
        long summa = summaSom * 100;
        long kom = komissiya.hisobla(summa);

        // 5. Kunlik limit
        c.kunniTekshir();
        if (c.getBugunYechilgan() + summa > c.getKunlikLimit()) {
            throw new IllegalArgumentException("Kunlik limit oshib ketdi");
        }

        // 6. Mablag' yetarlimi
        if (c.getAmount() < summa + kom) {
            throw new IllegalArgumentException("Mablag' yetarli emas");
        }

        // 7. Hamma tekshiruvdan o'tdi: pulni yechamiz
        c.setAmount(c.getAmount() - summa - kom);
        c.setBugunYechilgan((int) (c.getBugunYechilgan() + summa));
        c.setJamiKomissiya((int) (c.getJamiKomissiya() + kom));

        // 8. Faylga saqlash va natijani qaytarish
        repo.save(c);

        tarix.qoshish(
                c.getCardNumber(),
                "YECHISH",
                summaSom,
                kom / 100,
                c.getAmount() / 100,
                null,               // sender yo'q
                null                // receiver yo'q
        );
        return c;
    }
}