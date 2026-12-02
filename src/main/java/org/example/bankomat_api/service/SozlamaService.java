package org.example.bankomat_api.service;

import org.example.bankomat_api.model.Client;
import org.example.bankomat_api.repository.ClientJsonFile;
import org.example.bankomat_api.repository.ClientRepository;
import org.springframework.stereotype.Service;

@Service
public class SozlamaService {

    private final ClientRepository repo;

    public SozlamaService(ClientRepository repo) {
        this.repo = repo;
    }

    // ===== YORDAMCHI: kartani topadi va egasi ekanini tekshiradi =====
    private Client tasdiqla(String karta, String pin) {
        Client c = repo.findByCardNumber(karta)
                .orElseThrow(() -> new IllegalArgumentException("Karta topilmadi"));
        if (!c.isStatus()) {
            throw new IllegalArgumentException("Karta bloklangan");
        }
        if (!c.getPin().equals(pin)) {
            throw new IllegalArgumentException("PIN noto'g'ri");
        }
        return c;
    }

    // ===== PIN almashtirish =====
    public void pinOzgartirish(String karta, String eskiPin, String yangiPin) {
        Client c = tasdiqla(karta, eskiPin);          // ← 3 ta tekshiruv o'rniga

        if (!yangiPin.matches("\\d{4}")) {
            throw new IllegalArgumentException("PIN 4 ta raqamdan iborat bo'lishi kerak");
        }
        if (yangiPin.equals(eskiPin)) {
            throw new IllegalArgumentException("Yangi PIN eskisi bilan bir xil");
        }
        c.setPin(yangiPin);
        repo.save(c);
    }

    // ===== SMS yoqish/o'chirish =====
    public void smsOzgartirish(String karta, String pin, boolean yoqilgan) {
        Client c = tasdiqla(karta, pin);              // ← 3 ta tekshiruv o'rniga

        if (c.isSms() == yoqilgan) {
            throw new IllegalArgumentException("SMS allaqachon shu holatda");
        }
        c.setSms(yoqilgan);
        repo.save(c);
    }
    public void limitOzgartirish(String karta, String pin, long yangiLimit){
        Client c = tasdiqla(karta,pin);
        if (yangiLimit<=0){
            throw new IllegalArgumentException("Limit musbat bo'lishi kerak");
        }
        if (yangiLimit>20000000){
            throw new IllegalArgumentException("Limit 20,000,000 so'mdan oshmasligi kerak");
        }
        if (yangiLimit%5000!=0){
            throw new IllegalArgumentException("Limit 5000 ga karrali bo'lishi kerak");
        }
        long yangiLimitTiyin=yangiLimit*100;
        c.kunniTekshir();
        if (yangiLimitTiyin<c.getBugunYechilgan()){
            throw new IllegalArgumentException("Bugun bundan ko'proq yechilgan");
        }
        c.setKunlikLimit((int) yangiLimitTiyin);
        repo.save(c);
    }
}