package org.example.bankomat_api.service;
import org.springframework.stereotype.Service;
@Service
public class KomissiyaService {
    public static final int FOIZ = 1;
    public  long hisobla(long summa){
        return summa*FOIZ/100;
    }
}
