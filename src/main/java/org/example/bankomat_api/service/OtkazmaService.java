package org.example.bankomat_api.service;

import org.example.bankomat_api.model.Client;
import org.example.bankomat_api.repository.ClientRepository;
import org.example.bankomat_api.repository.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


@Service
public class OtkazmaService {
    private final ClientRepository repo;
    private final KomissiyaService komissiya;
    private final TarixService tarix;

    public OtkazmaService(ClientRepository repo, KomissiyaService komissiya, TarixService tarix) {
        this.repo = repo;
        this.komissiya = komissiya;
        this.tarix = tarix;
    }
    @Transactional
    public Client otkazma(String karta, String pin, String receiverCard,long summaSom){
        Client sender = repo.findByCardNumber(karta)
                .orElseThrow(() -> new IllegalArgumentException("Karta topilmadi!"));

        if (!sender.isStatus()){
            throw new IllegalArgumentException("Karta blocklangan");
        }
        if (!sender.getPin().equals(pin)){
            throw new IllegalArgumentException("PIN noto'g'ri");
        }
        Client receiver = repo.findByCardNumber(receiverCard)
                .orElseThrow(() -> new IllegalArgumentException("Qabul qiluvchi karta topilmadi!"));
        if (sender.getId().equals(receiver.getId())) {
            throw new IllegalArgumentException("O'z kartangizga o'tkaza olmaysiz");
        }
        if (summaSom<=0){
            throw new IllegalArgumentException("Summa musbat bolishi kerak");
        }
long summa = summaSom*100;
        long kom = komissiya.hisobla(summa);
        if (sender.getAmount()<summa+kom){
            throw new IllegalArgumentException("Mablag' yetarli emas!");
        }

        sender.setAmount(sender.getAmount()  - summa- kom);
        receiver.setAmount(receiver.getAmount()+summa);
        sender.setJamiKomissiya((int)(sender.getJamiKomissiya()+ kom));

        repo.save(sender);
        repo.save(receiver);
        // yuboruvchining daftari
        tarix.qoshish(
                sender.getCardNumber(),
                "OTKAZMA_CHIQIM",
                summaSom,
                kom / 100,
                sender.getAmount() / 100,
                null,           // sender
                receiver.getName()          // receiver
        );
        // qabul qiluvchining daftari
        tarix.qoshish(
                receiver.getCardNumber(),
                "OTKAZMA_KIRIM",
                summaSom,
                0,
                receiver.getAmount() / 100,
                sender.getName(),           // sender
                null          // receiver
        );
        return sender;
    }
}
