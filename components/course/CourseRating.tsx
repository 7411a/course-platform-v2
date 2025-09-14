'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Star, MessageSquare, ThumbsUp, Flag, Share2 } from 'lucide-react';

interface CourseRatingProps {
  courseId: string;
  currentRating?: number;
  totalReviews?: number;
  averageRating?: number;
}

export default function CourseRating({ courseId, currentRating = 0, totalReviews = 0, averageRating = 0 }: CourseRatingProps) {
  const [userRating, setUserRating] = useState(currentRating);
  const [hoverRating, setHoverRating] = useState(0);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewText, setReviewText] = useState('');
  const [reviews, setReviews] = useState([
    {
      id: '1',
  userName: 'ສົມໄຊ ໃຈດີ',
      rating: 5,
  comment: 'ຄອສນີ້ດີຫຼາຍ! ອະທິບາຍຊັດເຈນ ເຂົ້າໃຈງ່າຍ',
      date: '2025-01-15',
      helpful: 12
    },
    {
      id: '2', 
  userName: 'ມາລີ ສຸກໃຈ',
      rating: 4,
  comment: 'ເນື້ອຫາດີ ແຕ່ຢາກໃຫ້ມີຕົວຢ່າງເພີ່ມເຕີມ',
      date: '2025-01-10',
      helpful: 8
    }
  ]);

  const submitRating = async () => {
  // TODO: ສົ່ງຂໍ້ມູນໄປຫາ API
    console.log('Rating submitted:', userRating, reviewText);
    setShowReviewForm(false);
    setReviewText('');
  };

  const StarRating = ({ rating, onRate, onHover, interactive = false }: {
    rating: number;
    onRate?: (rating: number) => void;
    onHover?: (rating: number) => void;
    interactive?: boolean;
  }) => (
    <div className="flex">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`w-5 h-5 ${interactive ? 'cursor-pointer' : ''} ${
            star <= rating ? 'text-yellow-500 fill-current' : 'text-gray-300'
          }`}
          onClick={() => interactive && onRate?.(star)}
          onMouseEnter={() => interactive && onHover?.(star)}
          onMouseLeave={() => interactive && onHover?.(0)}
        />
      ))}
    </div>
  );

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>ການໃຫ້ຄະແນນແລະຣີວິວ</span>
          <Button variant="outline" size="sm">
            <Share2 className="w-4 h-4 mr-2" />
            ແບ່ງປັນ
          </Button>
        </CardTitle>
        <CardDescription>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <StarRating rating={averageRating} />
              <span className="font-medium">{averageRating.toFixed(1)}</span>
              <span className="text-gray-600">({totalReviews} ຣີວິວ)</span>
            </div>
          </div>
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* ສ່ວນໃຫ້ຄະແນນ */}
        <div className="border rounded-lg p-4">
          <h4 className="font-medium mb-3">ໃຫ້ຄະແນນຄອສນີ້</h4>
          <div className="flex items-center gap-4">
            <StarRating 
              rating={hoverRating || userRating}
              onRate={setUserRating}
              onHover={setHoverRating}
              interactive={true}
            />
            {userRating > 0 && (
              <Button 
                size="sm"
                onClick={() => setShowReviewForm(true)}
              >
                ຂຽນຣີວິວ
              </Button>
            )}
          </div>
        </div>

        {/* ຟອມຣີວິວ */}
        {showReviewForm && (
          <div className="border rounded-lg p-4 bg-gray-50">
            <h4 className="font-medium mb-3">ຂຽນຣີວິວ</h4>
            <textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="ແບ່ງປັນປະສົບການຮຽນຂອງທ່ານ..."
              className="w-full h-24 p-3 border rounded-md resize-none"
            />
            <div className="flex gap-2 mt-3">
              <Button size="sm" onClick={submitRating}>
                ສົ່ງຣີວິວ
              </Button>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => setShowReviewForm(false)}
              >
                ຍົກເລີກ
              </Button>
            </div>
          </div>
        )}

        {/* ລາຍການຣີວິວ */}
        <div className="space-y-4">
          <h4 className="font-medium">ຣີວິວຈາກນັກຮຽນ</h4>
          {reviews.map((review) => (
            <div key={review.id} className="border rounded-lg p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium">{review.userName}</span>
                    <StarRating rating={review.rating} />
                  </div>
                  <p className="text-gray-600 text-sm">{review.date}</p>
                </div>
                <Button variant="ghost" size="sm">
                  <Flag className="w-4 h-4" />
                </Button>
              </div>
              
              <p className="text-gray-800 mb-3">{review.comment}</p>
              
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" className="text-gray-600">
                  <ThumbsUp className="w-4 h-4 mr-1" />
                  ເປັນປະໂຫຍດ ({review.helpful})
                </Button>
                <Button variant="ghost" size="sm" className="text-gray-600">
                  <MessageSquare className="w-4 h-4 mr-1" />
                  ຕອບກັບ
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
