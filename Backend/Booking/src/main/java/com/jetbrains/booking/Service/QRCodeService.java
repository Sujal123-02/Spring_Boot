package com.jetbrains.booking.Service;

public interface QRCodeService {

    byte[] generateQrCodePng(String content, int width, int height);
}
