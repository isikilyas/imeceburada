class Review {
  final String id;
  final String applicationId;
  final String authorId;
  final bool isMine;
  final int rating;
  final String? comment;
  final String createdAt;

  const Review({
    required this.id,
    required this.applicationId,
    required this.authorId,
    required this.isMine,
    required this.rating,
    this.comment,
    required this.createdAt,
  });

  factory Review.fromJson(Map<String, dynamic> json) => Review(
        id: json['id'] as String,
        applicationId: json['applicationId'] as String,
        authorId: json['authorId'] as String,
        isMine: json['isMine'] as bool,
        rating: json['rating'] as int,
        comment: json['comment'] as String?,
        createdAt: json['createdAt'] as String,
      );
}

class ReviewsResponse {
  final bool canReview;
  final List<Review> reviews;

  const ReviewsResponse({required this.canReview, required this.reviews});

  factory ReviewsResponse.fromJson(Map<String, dynamic> json) => ReviewsResponse(
        canReview: json['canReview'] as bool,
        reviews: (json['reviews'] as List).map((e) => Review.fromJson(e as Map<String, dynamic>)).toList(),
      );
}
