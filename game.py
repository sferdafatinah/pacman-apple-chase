import pygame
import random

# Inisialisasi pygame
pygame.init()
pygame.font.init()
pygame.mixer.init()
pygame.mixer.music.set_volume(1.0)  # 1.0 adalah volume maksimum
from enum import Enum

import os
# Memuat suara
ouch = pygame.mixer.Sound('C:\\pycharm\\game\\asset\\sound_effect.wav')

# Memutar suara
ouch.play()

# Menunggu beberapa detik agar suara dapat diputar
pygame.time.delay(1000)  # Tunggu 1 detik

# Ukuran layar
SCREEN_WIDTH = 600
SCREEN_HEIGHT = 400
screen = pygame.display.set_mode((SCREEN_WIDTH, SCREEN_HEIGHT))
pygame.display.set_caption("Pac-Man Game")

# Warna
BLACK = (0, 0, 0)
WHITE = (255, 255, 255)

# Kecepatan permainan
FPS = 60
clock = pygame.time.Clock()

# Memuat gambar latar belakang
background_image = pygame.image.load("asset/background.png")
background_image = pygame.transform.scale(background_image, (SCREEN_WIDTH, SCREEN_HEIGHT))

# Memuat gambar apel
pellet_image = pygame.image.load("asset/apel.png")
pellet_image = pygame.transform.scale(pellet_image, (20, 20))  # Ukuran apel

# Memuat gambar Pac-Man untuk setiap arah
pacman_images = {
    'RIGHT': [pygame.transform.scale(pygame.image.load("asset/pacman_right_1.png"), (40, 40)),
              pygame.transform.scale(pygame.image.load("asset/pacman_right_2.png"), (40, 40))],
    'LEFT': [pygame.transform.scale(pygame.image.load("asset/pacman_left_1.png"), (40, 40)),
             pygame.transform.scale(pygame.image.load("asset/pacman_left_2.png"), (40, 40))],
    'UP': [pygame.transform.scale(pygame.image.load("asset/pacman_up_1.png"), (40, 40)),
           pygame.transform.scale(pygame.image.load("asset/pacman_up_2.png"), (40, 40))],
    'DOWN': [pygame.transform.scale(pygame.image.load("asset/pacman_down_1.png"), (40, 40)),
             pygame.transform.scale(pygame.image.load("asset/pacman_down_2.png"), (40, 40))]
}
current_pacman_images = pacman_images['RIGHT']  # Default arah Pac-Man
image_index = 0  # Indeks gambar yang digunakan untuk mengganti
last_change_time = pygame.time.get_ticks()

enemy_image = pygame.image.load("asset/ghost.png")
enemy_image = pygame.transform.scale(enemy_image, (40, 40))  # Sesuaikan ukuran musuh

# Pac-Man
pacman_x = SCREEN_WIDTH // 2
pacman_y = SCREEN_HEIGHT // 2
pacman_speed = 3
pacman_direction = 'RIGHT'  # Arah default

# Musuh
enemy_x = random.randint(0, SCREEN_WIDTH - 40)
enemy_y = random.randint(0, SCREEN_HEIGHT - 40)
enemy_speed = 1

# Pellets (apel)
pellet_size = 20
pellet_positions = [
    (random.randint(0, SCREEN_WIDTH - pellet_size), random.randint(0, SCREEN_HEIGHT - pellet_size))
    for _ in range(10)  # Jumlah awal pellets
]

# Skor & Level
score = 0
level = 1
font = pygame.font.Font(None, 36)

def draw_pellets(positions):
    for pos in positions:
        screen.blit(pellet_image, pos)

# Main loop
running = True
while running:
    # Gambar latar belakang
    screen.blit(background_image, (0, 0))

    # Event handling
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False
        if event.type == pygame.KEYDOWN:
            if event.key == pygame.K_UP:
                pacman_direction = 'UP'
            elif event.key == pygame.K_DOWN:
                pacman_direction = 'DOWN'
            elif event.key == pygame.K_LEFT:
                pacman_direction = 'LEFT'
            elif event.key == pygame.K_RIGHT:
                pacman_direction = 'RIGHT'

    # Perbarui gambar Pac-Man setiap 1 detik
    current_time = pygame.time.get_ticks()
    if current_time - last_change_time > 500:  # Setiap 500ms ganti gambar
        image_index = (image_index + 1) % 2
        last_change_time = current_time

    current_pacman_images = pacman_images[pacman_direction]
    current_pacman_image = current_pacman_images[image_index]

    # Gerakan Pac-Man
    if pacman_direction == 'UP' and pacman_y > 0:
        pacman_y -= pacman_speed
    if pacman_direction == 'DOWN' and pacman_y < SCREEN_HEIGHT - 40:
        pacman_y += pacman_speed
    if pacman_direction == 'LEFT' and pacman_x > 0:
        pacman_x -= pacman_speed
    if pacman_direction == 'RIGHT' and pacman_x < SCREEN_WIDTH - 40:
        pacman_x += pacman_speed

    # Gerakan musuh (mengikuti Pac-Man)
    if enemy_x < pacman_x:
        enemy_x += enemy_speed
    elif enemy_x > pacman_x:
        enemy_x -= enemy_speed

    if enemy_y < pacman_y:
        enemy_y += enemy_speed
    elif enemy_y > pacman_y:
        enemy_y -= enemy_speed

    # Deteksi tabrakan musuh
    pacman_rect = pygame.Rect(pacman_x, pacman_y, 40, 40)
    enemy_rect = pygame.Rect(enemy_x, enemy_y, 40, 40)
    if pacman_rect.colliderect(enemy_rect):
        running = False  # Game over

    # Deteksi makan pellets
    for pellet in pellet_positions[:]:
        pellet_rect = pygame.Rect(pellet[0], pellet[1], pellet_size, pellet_size)
        if pacman_rect.colliderect(pellet_rect):
            pellet_positions.remove(pellet)
            score += 1

    # Cek jika semua pellets habis (Naik level)
    if not pellet_positions:
        level += 1
        pacman_speed += 1  # Pac-Man jadi lebih cepat
        enemy_speed += 1  # Musuh juga lebih cepat
        pellet_positions = [
            (random.randint(0, SCREEN_WIDTH - pellet_size), random.randint(0, SCREEN_HEIGHT - pellet_size))
            for _ in range(10 + level * 2)  # Tambah jumlah pellets di level berikutnya
        ]

    # Gambar objek
    screen.blit(current_pacman_image, (pacman_x, pacman_y))
    screen.blit(enemy_image, (enemy_x, enemy_y))
    draw_pellets(pellet_positions)

    # Tampilkan skor dan level
    score_text = font.render(f"Score: {score}", True, WHITE)
    level_text = font.render(f"Level: {level}", True, WHITE)
    screen.blit(score_text, (10, 10))
    screen.blit(level_text, (10, 40))

    # Perbarui layar
    pygame.display.flip()
    clock.tick(FPS)

pygame.quit()
