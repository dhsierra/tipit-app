from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.models.entities import (
    AuthProvider,
    FavoriteVenue,
    PaymentMethod,
    PayoutMethodType,
    TipMode,
    Tipee,
    User,
    UserRole,
    Venue,
    VenueCategory,
    VenuePhoto,
)


def seed_database(db: Session) -> None:
    if db.query(User).first():
        return

    tipper = User(
        email="tipper@tipit.app",
        full_name="Ana Tipper",
        hashed_password=get_password_hash("tipit123"),
        role=UserRole.TIPPER,
        auth_provider=AuthProvider.EMAIL,
        location_enabled=True,
        notifications_enabled=True,
        neighborhood="Palermo",
        latitude=-34.5875,
        longitude=-58.4250,
        onboarding_complete=True,
    )
    owner = User(
        email="owner@tipit.app",
        full_name="Carlos Owner",
        hashed_password=get_password_hash("tipit123"),
        role=UserRole.OWNER,
        auth_provider=AuthProvider.EMAIL,
        onboarding_complete=True,
    )
    db.add_all([tipper, owner])
    db.flush()

    db.add(
        PaymentMethod(
            user_id=tipper.id,
            method_type=PayoutMethodType.MERCADOPAGO,
            label="MercadoPago",
            account_ref="ana.mp@email.com",
            is_default=True,
        )
    )

    venues_data = [
        {
            "name": "Bar El Farol",
            "description": "Cócteles de autor y buena onda en Palermo.",
            "category": VenueCategory.BAR,
            "logo_url": "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=200",
            "address": "Honduras 5600, CABA",
            "neighborhood": "Palermo",
            "city": "Buenos Aires",
            "latitude": -34.5860,
            "longitude": -58.4300,
            "tip_mode": TipMode.PER_PERSON,
            "photo": "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800",
            "tipees": [
                ("Lucía", "Gómez", "https://i.pravatar.cc/150?img=5"),
                ("Martín", "Ruiz", "https://i.pravatar.cc/150?img=12"),
            ],
        },
        {
            "name": "Café Norte",
            "description": "Café de especialidad y pastelería casera.",
            "category": VenueCategory.CAFE,
            "logo_url": "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=200",
            "address": "Santa Fe 3200, CABA",
            "neighborhood": "Palermo",
            "city": "Buenos Aires",
            "latitude": -34.5890,
            "longitude": -58.4120,
            "tip_mode": TipMode.PER_TEAM,
            "photo": "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800",
            "tipees": [
                ("Sofía", "Paz", "https://i.pravatar.cc/150?img=9"),
                ("Diego", "López", "https://i.pravatar.cc/150?img=15"),
                ("Valentina", "Mora", "https://i.pravatar.cc/150?img=20"),
            ],
        },
        {
            "name": "Resto Sur",
            "description": "Cocina argentina contemporánea.",
            "category": VenueCategory.RESTAURANT,
            "logo_url": "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=200",
            "address": "Thames 1800, CABA",
            "neighborhood": "Palermo",
            "city": "Buenos Aires",
            "latitude": -34.5915,
            "longitude": -58.4285,
            "tip_mode": TipMode.PER_PERSON,
            "photo": "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800",
            "tipees": [
                ("Julián", "Castro", "https://i.pravatar.cc/150?img=33"),
                ("Camila", "Sosa", "https://i.pravatar.cc/150?img=47"),
            ],
        },
        {
            "name": "Parking Centro",
            "description": "Estacionamiento cubierto 24hs.",
            "category": VenueCategory.PARKING,
            "logo_url": "https://images.unsplash.com/photo-1506521781263-d8422e82f27a?w=200",
            "address": "Corrientes 1500, CABA",
            "neighborhood": "Centro",
            "city": "Buenos Aires",
            "latitude": -34.6037,
            "longitude": -58.3816,
            "tip_mode": TipMode.PER_PERSON,
            "photo": "https://images.unsplash.com/photo-1506521781263-d8422e82f27a?w=800",
            "tipees": [("Pedro", "Núñez", "https://i.pravatar.cc/150?img=52")],
        },
    ]

    created_venues: list[Venue] = []
    for data in venues_data:
        venue = Venue(
            owner_id=owner.id,
            name=data["name"],
            description=data["description"],
            category=data["category"],
            logo_url=data["logo_url"],
            address=data["address"],
            neighborhood=data["neighborhood"],
            city=data["city"],
            latitude=data["latitude"],
            longitude=data["longitude"],
            tip_mode=data["tip_mode"],
            payout_method_type=PayoutMethodType.MERCADOPAGO,
            payout_account="owner.mp@tipit.app",
        )
        db.add(venue)
        db.flush()
        db.add(VenuePhoto(venue_id=venue.id, url=data["photo"], sort_order=0))
        for first, last, photo in data["tipees"]:
            db.add(
                Tipee(
                    venue_id=venue.id,
                    first_name=first,
                    last_name=last,
                    photo_url=photo,
                    payout_method_type=PayoutMethodType.MERCADOPAGO,
                    payout_account=f"{first.lower()}.{last.lower()}@mp.app",
                )
            )
        created_venues.append(venue)

    # Tipper favorites: first two Palermo spots
    db.add(FavoriteVenue(user_id=tipper.id, venue_id=created_venues[0].id))
    db.add(FavoriteVenue(user_id=tipper.id, venue_id=created_venues[1].id))
    db.commit()
