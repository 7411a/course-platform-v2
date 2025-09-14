'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Search, Filter, X, Star } from 'lucide-react';

interface CourseSearchProps {
  onSearchResults?: (results: any[]) => void;
}

interface Course {
  id: string;
  title: string;
  category: string;
  level: string;
  duration: number;
  rating: number;
  students: number;
  price: number;
  thumbnail: string;
}

export default function CourseSearch({ onSearchResults }: CourseSearchProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedDuration, setSelectedDuration] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [results, setResults] = useState<Course[]>([]);

  const categories = [
    'ທັງໝົດ',
    'ເຄື່ອງສຽງລົດຍົນ', 
    'ອະໄຫຼ່ລົດຍົນ',
    'ການຕິດຕັ້ງ',
    'ການຊ່ອມບຳລຸງ',
    'ໂປຣແກຣມມິ່ງ',
    'ດີໄຊນ໌',
    'ການຕະຫຼາດ'
  ];

  const levels = ['ທັງໝົດ', 'ເລີ່ມຕົ້ນ', 'ກາງ', 'ສູງ'];
  const durations = ['ທັງໝົດ', 'ໜ້ອຍກວ່າ 2 ຊມ.', '2-5 ຊມ.', '5-10 ຊມ.', 'ຫຼາຍກວ່າ 10 ຊມ.'];

  // Real search function
  const performSearch = async () => {
    try {
      const params = new URLSearchParams({
        q: searchTerm,
        category: selectedCategory === 'ທັງໝົດ' ? '' : selectedCategory,
        level: selectedLevel === 'ທັງໝົດ' ? '' : selectedLevel,
        minRating: minRating.toString()
      });

      const response = await fetch(`/api/courses/search?${params}`);
      if (response.ok) {
        const data = await response.json();
        setResults(data.courses || []);
        onSearchResults?.(data.courses || []);
      } else {
        setResults([]);
        onSearchResults?.([]);
      }
    } catch (error) {
      console.error('Error searching courses:', error);
      setResults([]);
      onSearchResults?.([]);
    }
  };

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      performSearch();
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm, selectedCategory, selectedLevel, selectedDuration, minRating]);

  const clearFilters = () => {
    setSelectedCategory('');
    setSelectedLevel('');
    setSelectedDuration('');
    setMinRating(0);
    setSearchTerm('');
  };

  const activeFiltersCount = [selectedCategory, selectedLevel, selectedDuration].filter(Boolean).length + (minRating > 0 ? 1 : 0);

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
        <Input
          type="text"
          placeholder="ຄົ້ນຫາຄອສຮຽນ..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 pr-20"
        />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowFilters(!showFilters)}
          className="absolute right-2 top-1/2 transform -translate-y-1/2"
        >
          <Filter className="w-4 h-4 mr-1" />
          ຕົວກອງ
          {activeFiltersCount > 0 && (
            <Badge variant="destructive" className="ml-1 px-1 py-0 text-xs">
              {activeFiltersCount}
            </Badge>
          )}
        </Button>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Category Filter */}
              <div>
                <label className="text-sm font-medium mb-2 block">ໝວດໝູ່</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full p-2 border rounded-md text-sm"
                >
                  {categories.map(category => (
                    <option key={category} value={category === 'ທັງໝົດ' ? '' : category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              {/* Level Filter */}
              <div>
                <label className="text-sm font-medium mb-2 block">ລະດັບຄວາມຍາກ</label>
                <select
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className="w-full p-2 border rounded-md text-sm"
                >
                  {levels.map(level => (
                    <option key={level} value={level === 'ທັງໝົດ' ? '' : level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>

              {/* Duration Filter */}
              <div>
                <label className="text-sm font-medium mb-2 block">ໄລຍະເວລາ</label>
                <select
                  value={selectedDuration}
                  onChange={(e) => setSelectedDuration(e.target.value)}
                  className="w-full p-2 border rounded-md text-sm"
                >
                  {durations.map(duration => (
                    <option key={duration} value={duration === 'ທັງໝົດ' ? '' : duration}>
                      {duration}
                    </option>
                  ))}
                </select>
              </div>

              {/* Rating Filter */}
              <div>
                <label className="text-sm font-medium mb-2 block">ຄະແນນຂັ້ນຕ່ຳ</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map(rating => (
                    <button
                      key={rating}
                      onClick={() => setMinRating(rating === minRating ? 0 : rating)}
                      className="p-1"
                    >
                      <Star 
                        className={`w-4 h-4 ${
                          rating <= minRating ? 'text-yellow-500 fill-current' : 'text-gray-300'
                        }`} 
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center mt-4 pt-4 border-t">
              <span className="text-sm text-gray-600">
                ພົບ {results.length} ຄອສ
              </span>
              {activeFiltersCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                >
                  <X className="w-4 h-4 mr-1" />
                  ລ້າງຕົວກອງ
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Active Filters */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedCategory && (
            <Badge variant="secondary" className="flex items-center gap-1">
              {selectedCategory}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => setSelectedCategory('')}
              />
            </Badge>
          )}
          {selectedLevel && (
            <Badge variant="secondary" className="flex items-center gap-1">
              {selectedLevel}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => setSelectedLevel('')}
              />
            </Badge>
          )}
          {selectedDuration && (
            <Badge variant="secondary" className="flex items-center gap-1">
              {selectedDuration}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => setSelectedDuration('')}
              />
            </Badge>
          )}
          {minRating > 0 && (
            <Badge variant="secondary" className="flex items-center gap-1">
              {minRating}+ ດາວ
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => setMinRating(0)}
              />
            </Badge>
          )}
        </div>
      )}

      {/* Search Results Summary */}
      {searchTerm && (
        <div className="text-sm text-gray-600">
          ຜົນການຄົ້ນຫາສຳລັບ "<span className="font-medium">{searchTerm}</span>" 
          <span className="ml-2">({results.length} ລາຍການ)</span>
        </div>
      )}
    </div>
  );
}
