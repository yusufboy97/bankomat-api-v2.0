package org.example.bankomat_api.service;

import org.example.bankomat_api.model.Client;
import org.example.bankomat_api.repository.ClientRepository;
import org.springframework.stereotype.Service;

@Service
public class PulQoshishService {
    private final ClientRepository repo;
    private final TarixService tarix;

    public PulQoshishService(ClientRepository repo, TarixService tarix) {
        this.repo = repo;
        this.tarix = tarix;
    }
    public Client toldirish(String karta, String pin, long summaSom){
        Client c = repo.findByCardNumber(karta)
                .orElseThrow(() -> new IllegalArgumentException("Karta topilmadi"));
        if (!c.isStatus()){
            throw new IllegalArgumentException("Karta blocklangan");
        }
        if (!c.getPin().equals(pin)){
            throw new IllegalArgumentException("PIN noto'g'ri");
        }
        if (summaSom<=0){
            throw new IllegalArgumentException("Kiritilayotgan summa 0 dan katta bo'lishi kerak");
        }
        if (summaSom%5000 !=0){
            throw new IllegalArgumentException("Summa 5000 ga karrali bolionishi kerak");
        }
        long summa= summaSom*100;
        c.setAmount(c.getAmount()+summa);
        repo.save(c);
        tarix.qoshish(
                c.getCardNumber(),
                "TOLDIRISH",
                summaSom,
                0,
                c.getAmount() / 100,
                null,               // sender yo'q
                null                // receiver yo'q
        ); return c;
    }
}
